import dotenv from 'dotenv';
import { Submission, SubmissionBase, SettlementRange, SimilarCase, TreatmentLevel } from '../models/submission.model';
import fetch from "node-fetch";
import { GoogleGenerativeAI } from '@google/generative-ai';

import { findSimilarCases } from './submission.service'; // Import the findSimilarCases function

// Load environment variables
dotenv.config();

// Initialize Google Generative AI with API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY || '');
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

// Treatment severity mapping for scoring algorithm
const treatmentSeverityMap: Record<TreatmentLevel, number> = {
  'none': 0,
  'urgent_care': 3,
  'primary_care': 2,
  'chiropractor': 2,
  'physical_therapy': 3,
  'specialist': 4,
  'surgery': 5
};

/**
 * Improved function to call the Gemini API with better error handling and parsing
 */
export async function callLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  try {
    // Create a more structured prompt for better JSON responses
    const combinedPrompt = `${systemPrompt}

${userPrompt}

IMPORTANT: You must respond with a valid JSON object. 
Your response should begin with a JSON object and contain no other text, markdown formatting, 
or commentary before or after the JSON.`;

    console.log("Calling Gemini API...");
    
    // Generate content with structured parameters
    const result = await model.generateContent(combinedPrompt);
    const response = await result.response;
    const text = response.text();
    
    // Debug logging
    console.log("Raw response received from Gemini");
    
    // Clean the response to ensure it's valid JSON
    let cleanedJson = text.trim();
    
    // Remove any markdown code block formatting if present
    if (cleanedJson.startsWith("```json")) {
      cleanedJson = cleanedJson.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    } else if (cleanedJson.startsWith("```")) {
      cleanedJson = cleanedJson.replace(/^```\s*/, "").replace(/\s*```$/, "");
    }
    
    // Validate that it's proper JSON by parsing it
    try {
      JSON.parse(cleanedJson);
    } catch (parseError) {
      console.error("Response is not valid JSON:", parseError);
      console.log("Attempting to extract JSON from response...");
      
      // Try to extract JSON from the text by finding content between curly braces
      const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedJson = jsonMatch[0];
        // Validate the extracted JSON
        JSON.parse(cleanedJson); // If this fails, it will be caught by the outer try/catch
      } else {
        throw new Error("Could not extract valid JSON from response");
      }
    }
    
    return cleanedJson;
  } catch (error) {
    console.error("Error in callLLM:", error);
    
    // Return a fallback JSON string that can be parsed by the calling function
    return JSON.stringify({
      settlementRange: { low: 15000, high: 45000 },
      settlementRationale: "Generated as fallback due to LLM error. Based on typical personal injury settlements.",
      similarCases: [
        { title: "Rear-end Collision", outcome: 25000, summary: "Similar medical expenses and treatment duration." },
        { title: "Slip and Fall Case", outcome: 30000, summary: "Comparable injuries requiring similar treatment." },
        { title: "Minor Car Accident", outcome: 22500, summary: "Similar fault percentage and medical expenses." }
      ]
    });
  }
}

/**
 * Generate settlement evaluation using Gemini
 * Option to use real similar cases from Supabase if available
 * @param submissionData The submission data
 * @param useRealCases Whether to use real cases from Supabase (default: false)
 */
export async function generateSettlementEvaluation(
  submissionData: SubmissionBase,
  useRealCases = false // Set to true to use real cases from Supabase
): Promise<{
  settlementRange: SettlementRange;
  settlementRationale: string;
  similarCases: SimilarCase[];
  settlementScore: number;
}> {
  try {
    // Calculate settlement score (0-100) based on injury severity
    const settlementScore = calculateSettlementScore(submissionData);
    
    // Get real similar cases from Supabase if enabled
    let dbSimilarCases: SimilarCase[] = [];
    if (useRealCases) {
      console.log("Fetching similar cases from Supabase...");
      try {
        // Make sure submissionData has all required fields to prevent errors
        if (submissionData && submissionData.treatmentLevel && submissionData.medicalBillsTotal) {
          // Create a clean copy of submissionData with all required fields
          const cleanSubmission: SubmissionBase = {
            // Required fields from SubmissionBase with defaults if missing
            fullName: submissionData.fullName || 'Unknown',
            email: submissionData.email || 'unknown@example.com',
            phone: submissionData.phone || '000-000-0000',
            accidentDescription: submissionData.accidentDescription || 'No description provided',
            medicalBillsUrls: submissionData.medicalBillsUrls || [],
            
            // The fields we need for similar case matching
            treatmentLevel: submissionData.treatmentLevel,
            medicalBillsTotal: submissionData.medicalBillsTotal,
            weeksOfTreatment: submissionData.weeksOfTreatment || 0,
            lostWagesTotal: submissionData.lostWagesTotal || 0,
            sharedFaultPercentage: submissionData.sharedFaultPercentage || 0,
            
            // Only include ID if it's a valid UUID
            ...(submissionData.id && typeof submissionData.id === 'string' && 
                submissionData.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i) ? 
                { id: submissionData.id } : {})
          };
          
          dbSimilarCases = await findSimilarCases(cleanSubmission, 5); // Get 5 instead of 3 for better selection
          console.log(`Found ${dbSimilarCases.length} similar cases in database`);
          
          // Log details of found cases for debugging
          if (dbSimilarCases.length > 0) {
            console.log("Similar cases details:");
            dbSimilarCases.forEach((c, i) => {
              console.log(`Case ${i+1}: ${c.title}, Settlement: $${c.outcome.toLocaleString()}`);
            });
          }
        } else {
          console.error("Invalid submission data for finding similar cases");
        }
      } catch (error) {
        console.error("Error retrieving similar cases:", error);
        // Continue with AI-generated cases on error
      }
    }

    // Prepare system prompt with explicit JSON structure instructions
    const systemPrompt = `You are a legal assistant specializing in personal injury cases. 
You will evaluate a personal injury case and provide a JSON response with three key elements:
1. A settlement range (low and high estimates in USD)
2. A short rationale explaining the estimate (2-3 sentences)
3. 3 similar cases the law firm has won (with title, outcome amount, and a brief summary)

Make your evaluation based on the provided case details including:
- Treatment level (none, urgent care, primary care, chiropractor, physical therapy, specialist, surgery)
- Duration of treatment in weeks
- Total medical bills
- Lost wages
- Shared fault percentage

Be realistic but optimistic in your assessment. Similar cases should be relevant to the injury type and settlement amount.`;

    // Prepare user prompt with case details and explicit JSON format instructions
    const userPrompt = `Please evaluate this personal injury case:
    
Full name: ${submissionData.fullName}
Accident description: ${submissionData.accidentDescription}
Treatment level: ${submissionData.treatmentLevel}
Weeks of treatment: ${submissionData.weeksOfTreatment}
Medical bills total: $${submissionData.medicalBillsTotal}
Lost wages total: $${submissionData.lostWagesTotal}
Shared fault percentage: ${submissionData.sharedFaultPercentage}%

Your response MUST be a valid JSON object with EXACTLY this structure:
{
  "settlementRange": {
    "low": [number - minimum settlement amount],
    "high": [number - maximum settlement amount]
  },
  "settlementRationale": [string - 2-3 sentences explaining the settlement estimate],
  "similarCases": [
    {
      "title": [string - name of similar case],
      "outcome": [number - settlement amount],
      "summary": [string - brief description of case similarities]
    },
    {
      "title": [string],
      "outcome": [number],
      "summary": [string]
    },
    {
      "title": [string],
      "outcome": [number],
      "summary": [string]
    }
  ]
}`;

    // Call Gemini API via our improved function
    const content = await callLLM(systemPrompt, userPrompt);
    console.log("Parsing response from Gemini");
    
    // Parse JSON response
    let evaluationResult;
    try {
      evaluationResult = JSON.parse(content);
      console.log("Successfully parsed JSON from Gemini");
    } catch (parseError) {
      console.error("Failed to parse JSON from Gemini:", parseError);
      
      // Fallback data if parsing fails
      evaluationResult = {
        settlementRange: { low: 15000, high: 45000 },
        settlementRationale: "Generated as fallback due to JSON parsing error. Based on typical personal injury settlements.",
        similarCases: [
          { title: "Rear-end Collision", outcome: 25000, summary: "Similar medical expenses and treatment duration." },
          { title: "Slip and Fall Case", outcome: 30000, summary: "Comparable injuries requiring similar treatment." },
          { title: "Minor Car Accident", outcome: 22500, summary: "Similar fault percentage and medical expenses." }
        ]
      };
    }
    
    // Validate response has all required fields
    if (!evaluationResult.settlementRange?.low || !evaluationResult.settlementRange?.high || 
        !evaluationResult.settlementRationale || 
        !Array.isArray(evaluationResult.similarCases) || evaluationResult.similarCases.length === 0) {
      
      console.error('Invalid response structure from Gemini - missing required fields');
      
      // Fix any missing fields with reasonable defaults
      if (!evaluationResult.settlementRange || typeof evaluationResult.settlementRange !== 'object') {
        evaluationResult.settlementRange = { low: 15000, high: 45000 };
      }
      
      if (!evaluationResult.settlementRationale) {
        evaluationResult.settlementRationale = "Based on the information provided, this appears to be a standard personal injury case.";
      }
      
      if (!Array.isArray(evaluationResult.similarCases) || evaluationResult.similarCases.length === 0) {
        evaluationResult.similarCases = [
          { title: "Similar Car Accident", outcome: 25000, summary: "Similar medical expenses and treatment duration." },
          { title: "Slip and Fall Case", outcome: 30000, summary: "Comparable injuries requiring similar treatment." },
          { title: "Minor Car Accident", outcome: 22500, summary: "Similar fault percentage and medical expenses." }
        ];
      }
    }

    // Enhanced integration of real cases from database if available
    if (useRealCases && dbSimilarCases.length > 0) {
      console.log("Using real similar cases from the database");
      
      // If we have enough real cases, select the most relevant ones
      if (dbSimilarCases.length >= 3) {
        // Sort by relevance (first by treatment similarity, then by medical bills proximity)
        const sortedCases = [...dbSimilarCases].sort((a, b) => {
          // Extract treatment type from title
          const aTreatment = a.title.toLowerCase();
          const bTreatment = b.title.toLowerCase();
          const currentTreatment = submissionData.treatmentLevel.replace('_', ' ');
          
          // Check if treatments match
          const aMatchesTreatment = aTreatment.includes(currentTreatment);
          const bMatchesTreatment = bTreatment.includes(currentTreatment);
          
          if (aMatchesTreatment && !bMatchesTreatment) return -1;
          if (!aMatchesTreatment && bMatchesTreatment) return 1;
          
          // If both match or both don't match, compare settlement amounts
          const targetAmount = (submissionData.medicalBillsTotal * 2); // rough estimate
          return Math.abs(a.outcome - targetAmount) - Math.abs(b.outcome - targetAmount);
        });
        
        // Use top 3 most relevant cases
        evaluationResult.similarCases = sortedCases.slice(0, 3);
        console.log("Using top 3 most relevant cases from database");
      } 
      // Otherwise mix real cases with AI-generated ones
      else {
        // Take all real cases we have
        const combinedCases = [...dbSimilarCases];
        
        // Add AI-generated cases to fill the remaining slots, but make them more relevant
        // by adjusting their descriptions to better match the current case
        const aiCases = evaluationResult.similarCases
          .slice(0, 3 - dbSimilarCases.length)
          .map((c: SimilarCase) => ({
            ...c,
            summary: c.summary + ` Similar to the current case with ${submissionData.treatmentLevel.replace('_', ' ')} treatment.`
          }));
          
        combinedCases.push(...aiCases);
        evaluationResult.similarCases = combinedCases;
        console.log("Using mixed real and AI-generated cases");
      }
    } else if (dbSimilarCases.length === 0) {
      console.log("No similar cases found in database, using AI-generated cases");
    }

    return {
      settlementRange: {
        low: Number(evaluationResult.settlementRange.low),
        high: Number(evaluationResult.settlementRange.high)
      },
      settlementRationale: evaluationResult.settlementRationale,
      similarCases: evaluationResult.similarCases.map((caseData: any) => ({
        title: caseData.title,
        outcome: Number(caseData.outcome),
        summary: caseData.summary
      })).slice(0, 3), // Ensure we have exactly 3 cases
      settlementScore
    };
  } catch (error) {
    console.error('Error generating settlement evaluation:', error);
    
    // Provide fallback data in case of API failure
    return {
      settlementRange: { low: 10000, high: 50000 },
      settlementRationale: "Based on the information provided, this appears to be a standard personal injury case. The evaluation considers medical bills, treatment duration, and shared fault percentage.",
      similarCases: [
        { title: "Slip and Fall Injury", outcome: 25000, summary: "Client suffered minor injuries requiring physical therapy." },
        { title: "Car Accident Case", outcome: 35000, summary: "Whiplash injury with 3 months of treatment." },
        { title: "Workplace Injury", outcome: 40000, summary: "Back injury requiring specialist consultation." }
      ],
      settlementScore: calculateSettlementScore(submissionData)
    };
  }
}

/**
 * Calculate settlement score based on injury severity factors
 * Returns a score from 0-100
 */
function calculateSettlementScore(data: SubmissionBase): number {
  // Get severity score for treatment level (0-5)
  const treatmentSeverity = treatmentSeverityMap[data.treatmentLevel] || 1;
  
  // Treatment duration factor (0-10)
  const durationFactor = Math.min(10, data.weeksOfTreatment / 5);
  
  // Medical bills factor (0-40)
  const medicalBillsFactor = Math.min(40, (data.medicalBillsTotal / 10000) * 20);
  
  // Lost wages factor (0-20)
  const lostWagesFactor = Math.min(20, (data.lostWagesTotal / 5000) * 10);
  
  // Fault reduction
  const faultReduction = data.sharedFaultPercentage;
  
  // Calculate total score (0-100)
  let score = (treatmentSeverity * 5) + durationFactor + medicalBillsFactor + lostWagesFactor;
  
  // Apply fault reduction
  score = Math.max(0, score * (1 - (faultReduction / 100)));
  
  return Math.round(score);
}

/**
 * Analyze document text to extract relevant information
 * This enhances the settlement evaluation with data from uploaded documents
 */
export async function analyzeDocumentText(documentText: string): Promise<any> {
  try {
    const systemPrompt = "You are a document analysis expert. Extract key information from medical documents and bills that might be relevant for a personal injury settlement case in JSON format.";
    const userPrompt = `Extract key information from this document and return it as a JSON object with fields for diagnosis, treatment details, costs, and any other relevant information:
    
${documentText.substring(0, 1500)}... (truncated)

Your response must be a valid JSON object.`;
    
    const response = await callLLM(systemPrompt, userPrompt);
    
    try {
      // Try to parse as JSON first
      const parsedResponse = JSON.parse(response);
      return {
        analysis: parsedResponse,
        success: true
      };
    } catch (parseError) {
      // If parsing fails, return the raw response
      return {
        analysis: response,
        success: true
      };
    }
  } catch (error) {
    console.error('Error analyzing document text:', error);
    return {
      analysis: "Could not analyze document content",
      success: false
    };
  }
}
