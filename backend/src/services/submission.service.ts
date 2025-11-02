/**
 * @file Submission processing service
 * 
 * This service handles:
 * - Processing form submissions from Tally.so
 * - Finding similar cases for comparison
 * - Generating settlement evaluations
 * - Sending email reports to clients
 * - Managing database interactions for submissions
 */

import supabase, { TABLES } from '../config/supabase';
import { 
  Submission, 
  SubmissionBase, 
  TallySubmission,
  Document, 
  SimilarCase 
} from '../models/submission.model';
import { generateSettlementEvaluation } from './gemini.service';
import { generateCaseReport } from './pdf.service';
import { sendSettlementEmail } from './email.service';
import fetch from 'node-fetch';

/**
 * Upload a file from a URL to Supabase storage
 * 
 * @param url The URL of the file to download and upload
 * @param folder The folder name in Supabase storage
 * @returns The public URL of the uploaded file, or null if upload failed
 */
export async function uploadTallyFile(url: string, folder: string): Promise<string | null> {
  try {
    // Fetch the file from the URL
    const res = await fetch(url);
    if (!res.ok) return null;

    // Convert to buffer for upload
    const buffer = Buffer.from(await res.arrayBuffer());
    
    // Generate a unique filename using timestamp
    const name = `${folder}/${Date.now()}_${url.split('/').pop()?.split('?')[0] || 'file'}`;

    // Upload to Supabase storage
    const { error } = await supabase.storage
      .from('injury-documents')
      .upload(name, buffer, { 
        upsert: true, 
        contentType: 'application/pdf' 
      });
      
    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    // Return the public URL of the uploaded file
    return supabase.storage
      .from('injury-documents')
      .getPublicUrl(name).data.publicUrl;
      
  } catch (error) {
    console.error('Error uploading file:', error);
    return null;
  }
}

/**
 * Extract a field value from a Tally.so form submission
 * 
 * Handles different field types (text, dropdown, file upload) appropriately
 * 
 * @param payload The Tally.so form submission
 * @param fieldTitle The title of the field to extract
 * @returns The value of the field, or undefined if not found
 */
export function getFieldValue(payload: TallySubmission, fieldTitle: string): string | number | any | undefined {
  const field = payload.fields.find(f => f.label === fieldTitle);
  if (!field) return undefined;

  // Handle dropdown fields with special processing
  if (field.type === "DROPDOWN" && field.options && Array.isArray(field.value)) {
    let selectedText = '';
    
    field.options.some((option: any) => {
      if (option.id === field.value[0]) {
        selectedText = option.text;
        return true;
      }
      return false;
    });
    
    return selectedText;
  }
  
  // Handle file upload fields
  if (field.type === "FILE_UPLOAD") {
    return Array.isArray(field.value) ? field.value : [];
  } 
  
  // Handle regular fields (text, number, etc.)
  return field.value !== undefined && field.value !== null ? field.value : '';
}

/**
 * Find similar cases from the database based on submission characteristics
 * 
 * Uses a progressive filtering strategy to ensure useful results:
 * 1. First tries exact treatment level with similar bills
 * 2. If not enough results, broadens the medical bill range
 * 3. If still not enough, ignores treatment level
 * 
 * @param submission The submission to find similar cases for
 * @param limit Maximum number of similar cases to return (default: 3)
 * @returns Array of similar cases formatted for display
 */
export async function findSimilarCases(submission: SubmissionBase, limit = 3): Promise<SimilarCase[]> {
  // Validate submission object
  if (!submission) {
    console.error('Invalid submission object provided to findSimilarCases');
    return [];
  }
  
  // Validate UUID format if ID is present
  if (submission.id) {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(submission.id as string)) {
      console.warn(`Invalid UUID format in submission: "${submission.id}". ID will be ignored for similar cases search.`);
      const { id, ...submissionWithoutId } = submission;
      submission = submissionWithoutId as SubmissionBase;
    }
  }
  
  try {
    console.log(`Finding similar cases for treatment level: ${submission.treatmentLevel}, medical bills: $${submission.medicalBillsTotal}`);
    
    // Step 1: Try with exact treatment level and similar medical bills (±50%)
    let query = supabase
      .from(TABLES.SUBMISSIONS)
      .select('id, fullName, treatmentLevel, medicalBillsTotal, weeksOfTreatment, settlementRange, settlementRationale');
      
    if (submission.id) {
      query = query.neq('id', submission.id);
    }
    
    let { data, error } = await query
      .eq('treatmentLevel', submission.treatmentLevel)
      .gte('medicalBillsTotal', submission.medicalBillsTotal * 0.5)
      .lte('medicalBillsTotal', submission.medicalBillsTotal * 1.5)
      .order('createdAt', { ascending: false })
      .limit(limit);
      
    console.log(`Initial search found ${data?.length || 0} cases with exact treatment level and similar bills`);

    // Step 2: If not enough results, broaden the medical bills range
    if (!data || data.length < limit) {
      let broaderQuery = supabase
        .from(TABLES.SUBMISSIONS)
        .select('id, fullName, treatmentLevel, medicalBillsTotal, weeksOfTreatment, settlementRange, settlementRationale');
        
      if (submission.id) {
        broaderQuery = broaderQuery.neq('id', submission.id);
      }
      
      const { data: broaderData, error: broaderError } = await broaderQuery
        .eq('treatmentLevel', submission.treatmentLevel)
        .gte('medicalBillsTotal', submission.medicalBillsTotal * 0.3) // Wider range (±70%)
        .lte('medicalBillsTotal', submission.medicalBillsTotal * 1.7)
        .order('createdAt', { ascending: false })
        .limit(limit);
        
      console.log(`Broader search found ${broaderData?.length || 0} cases with exact treatment level and wider bill range`);

      if (broaderData && broaderData.length > 0) {
        data = broaderData;
        error = broaderError;
      }
    }

    // Step 3: If still not enough, ignore treatment level and just match on bills
    if (!data || data.length < limit) {
      let finalQuery = supabase
        .from(TABLES.SUBMISSIONS)
        .select('id, fullName, treatmentLevel, medicalBillsTotal, weeksOfTreatment, settlementRange, settlementRationale');
        
      if (submission.id) {
        finalQuery = finalQuery.neq('id', submission.id);
      }
      
      const { data: anyTreatmentData, error: anyTreatmentError } = await finalQuery
        .gte('medicalBillsTotal', submission.medicalBillsTotal * 0.4)
        .lte('medicalBillsTotal', submission.medicalBillsTotal * 1.6)
        .order('createdAt', { ascending: false })
        .limit(limit);
        
      console.log(`Final search found ${anyTreatmentData?.length || 0} cases with any treatment level`);

      if (anyTreatmentData && anyTreatmentData.length > 0) {
        data = anyTreatmentData;
        error = anyTreatmentError;
      }
    }

    // Handle errors or no results
    if (error || !data || data.length === 0) {
      console.error('Error fetching similar cases or no results found:', error);
      return [];
    }

    // Transform to SimilarCase format with improved formatting
    return data.map(item => {
      // Format treatment level for display (e.g., "primary_care" -> "Primary Care")
      const formattedTreatment = item.treatmentLevel
        .split('_')
        .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      
      // Calculate average settlement amount
      const avgSettlement = Math.round(
        (item.settlementRange.low + item.settlementRange.high) / 2
      );
      
      // Create a more detailed summary with formatted numbers
      const summary = `Similar case with ${item.weeksOfTreatment} weeks of ${formattedTreatment} treatment and $${item.medicalBillsTotal.toLocaleString()} in medical bills.`;
      
      return {
        title: `${formattedTreatment} Case`,
        outcome: avgSettlement,
        summary: summary
      };
    });
  } catch (error) {
    console.error('Error in findSimilarCases:', error);
    return [];
  }
}

/**
 * Process a new submission from Tally.so
 * 
 * This function:
 * 1. Extracts and converts form data
 * 2. Uploads documents to Supabase storage
 * 3. Generates a settlement evaluation using AI
 * 4. Stores the submission in the database
 * 5. Tracks document references
 * 
 * @param tallyData The Tally.so form submission data
 * @returns A processed submission with settlement evaluation
 */
export async function processSubmission(tallyData: TallySubmission): Promise<Submission> {
  try {
    // Extract and convert submission data from Tally format
    const submissionData = {
      fullName: getFieldValue(tallyData, "Full Name"),
      email: getFieldValue(tallyData, "Email address"),
      phone: getFieldValue(tallyData, "Phone number"),
      accidentDescription: getFieldValue(tallyData, "Accident Description"),
      treatmentLevel: getFieldValue(tallyData, "Treatment Level") || "none",
      weeksOfTreatment: Number(getFieldValue(tallyData, "Weeks of Treatment")) || 0,
      medicalBillsTotal: Number(getFieldValue(tallyData, "Medical bills total (USD)&nbsp;")) || 0,
      lostWagesTotal: Number(getFieldValue(tallyData, "Lost wages (USD)")) || 0,
      sharedFaultPercentage: Number(getFieldValue(tallyData, "Shared Fault % (0 - 100)")) || 0,
      medicalBillsUrls: (getFieldValue(tallyData, "Upload medical bills") || []).map((f: any) => ({
        file_name: f.name,
        file_url: f.url,
        file_type: f.mimeType,
        created_at: new Date()
      })),
      createdAt: new Date()
    };

    // Process uploaded medical bill documents
    const currentMedicalBillsDocuments = submissionData.medicalBillsUrls || [];
    
    // Upload documents to Supabase storage
    const supabaseUrls = await Promise.all(
      currentMedicalBillsDocuments.map((doc: any) => 
        uploadTallyFile(doc.file_url, 'medical-bills')
      )
    );
    
    // Update document URLs with Supabase storage URLs
    const validUrlsWithIndex = supabaseUrls
      .map((url, index) => ({ url, index }))
      .filter((item): item is { url: string, index: number } => item.url !== null);

    if (validUrlsWithIndex.length > 0) {
      validUrlsWithIndex.forEach(({ url, index }) => {
        currentMedicalBillsDocuments[index].file_url = url;
      });
    }
      
    // Get settlement evaluation from AI service
    // Use real similar cases from database when available
    const evaluationResult = await generateSettlementEvaluation(submissionData, true);

    // Create the full submission object
    const submission: Submission = {
      ...submissionData,
      settlementRange: evaluationResult.settlementRange,
      settlementRationale: evaluationResult.settlementRationale,
      similarCases: evaluationResult.similarCases,
      documentCount: 0,
      settlementScore: evaluationResult.settlementScore,
      updatedAt: new Date()
    };

    // Insert submission into Supabase
    const { data, error } = await supabase
      .from(TABLES.SUBMISSIONS)
      .insert([submission])
      .select()
      .single();

    if (error) {
      console.error('Error inserting submission:', error);
      throw new Error('Failed to save submission');
    }

    // Update with the generated ID
    const submissionId = data.id;
    submission.id = submissionId;
    
    const medicalBillsDocuments = submission.medicalBillsUrls || [];

    // Update document count
    submission.documentCount = medicalBillsDocuments.length;
    
    // Insert medical bill documents into the documents table
    if (medicalBillsDocuments.length > 0) {
      const medicalBillDocuments = medicalBillsDocuments.map(doc => ({
        submission_id: submissionId,
        file_name: doc.file_name,
        file_url: doc.file_url,
        file_type: doc.file_type || 'application/octet-stream',
        created_at: new Date()
      }));
      
      const { error: medicalBillsError } = await supabase
        .from(TABLES.DOCUMENTS)
        .insert(medicalBillDocuments);
        
      if (medicalBillsError) {
        console.error('Error inserting medical bill documents:', medicalBillsError);
      }
    }

    // Update submission with document count
    await supabase
      .from(TABLES.SUBMISSIONS)
      .update({
        documentCount: submission.documentCount,
        updatedAt: new Date()
      })
      .eq('id', submissionId);

    return submission;
  } catch (error) {
    console.error('Error processing submission:', error);
    throw error;
  }
}

/**
 * Generate PDF report and send email to client
 */
export async function sendClientReport(submission: Submission): Promise<{ success: boolean; error?: any }> {
  try {
    // Generate PDF report
    const pdfBuffer = await generateCaseReport(submission);

    // Send email with PDF attachment
    const emailResult = await sendSettlementEmail(submission, pdfBuffer);

    return { success: emailResult.success, error: emailResult.error };
  } catch (error) {
    console.error('Error sending client report:', error);
    return { success: false, error };
  }
}

/**
 * Get all submissions for the lawyer dashboard
 */
export async function getAllSubmissions(): Promise<Submission[]> {
  try {
    const { data, error } = await supabase
      .from(TABLES.SUBMISSIONS)
      .select('*')
      .order('createdAt', { ascending: false });

    if (error) {
      console.error('Error fetching submissions:', error);
      throw error;
    }

    return data as Submission[];
  } catch (error) {
    console.error('Error in getAllSubmissions:', error);
    throw error;
  }
}

/**
 * Get a single submission by ID
 */
export async function getSubmissionById(id: string): Promise<Submission | null> {
  try {
    const { data, error } = await supabase
      .from(TABLES.SUBMISSIONS)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching submission by ID:', error);
      return null;
    }

    return data as Submission;
  } catch (error) {
    console.error('Error in getSubmissionById:', error);
    return null;
  }
}
