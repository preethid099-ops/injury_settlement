import * as pdfjsLib from 'pdfjs-dist';
import { analyzeDocumentText } from './gemini.service';
import supabase from '../config/supabase';
import { createReadStream } from 'fs';
import { Readable } from 'stream';

/**
 * Extract text from a PDF buffer
 */
export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    // Load PDF data
    const loadingTask = pdfjsLib.getDocument({ data: pdfBuffer });
    const pdf = await loadingTask.promise;

    let fullText = '';
    
    // Extract text from each page
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map((item: any) => item.str);
      fullText += strings.join(' ') + '\n';
    }

    return fullText;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    return '';
  }
}

/**
 * Process and analyze a document
 * This extracts text from PDFs and then analyzes it
 */
export async function processDocument(
  fileBuffer: Buffer, 
  fileName: string,
  submissionId: string
): Promise<{ url: string; analysis: string }> {
  try {
    // Extract text from the document if it's a PDF
    let documentText = '';
    if (fileName.toLowerCase().endsWith('.pdf')) {
      documentText = await extractTextFromPDF(fileBuffer);
    } else {
      documentText = 'Non-PDF document (text extraction not supported)';
    }

    // Analyze document text if available
    let analysis = '';
    if (documentText && documentText.length > 0) {
      const result = await analyzeDocumentText(documentText);
      analysis = result.analysis || '';
    }

    // Upload file to Supabase storage
    const fileExt = fileName.split('.').pop();
    const fileKey = `${submissionId}/${Date.now()}.${fileExt}`;
    const filePath = `documents/${fileKey}`;
    
    // Convert buffer to readable stream
    const stream = new Readable();
    stream.push(fileBuffer);
    stream.push(null);
    
    // Upload to Supabase
    const { data, error } = await supabase.storage
      .from('injury-documents')
      .upload(filePath, fileBuffer, {
        contentType: getContentType(fileExt || ''),
        cacheControl: '3600',
        upsert: false
      });
      
    if (error) {
      console.error('Error uploading document to storage:', error);
      throw new Error('Failed to upload document');
    }
    
    // Get public URL for the uploaded file
    const { data: urlData } = supabase.storage
      .from('injury-documents')
      .getPublicUrl(filePath);
      
    return {
      url: urlData.publicUrl,
      analysis
    };
    
  } catch (error) {
    console.error('Error processing document:', error);
    throw error;
  }
}

/**
 * Get content type based on file extension
 */
function getContentType(fileExt: string): string {
  const contentTypes: Record<string, string> = {
    'pdf': 'application/pdf',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };
  
  return contentTypes[fileExt.toLowerCase()] || 'application/octet-stream';
}
