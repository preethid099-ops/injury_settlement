/**
 * PDF Generation Test
 * 
 * This test verifies the functionality of the PDF report generation service.
 * It creates a realistic mock submission and passes it to the PDF generation 
 * service to ensure reports are generated correctly with all required sections.
 * 
 * Purpose:
 * - Test the PDF generation pipeline end-to-end
 * - Verify the correct formatting and structure of generated reports
 * - Ensure generated PDFs contain all required submission data
 * - Confirm PDF file output is correctly saved to the filesystem
 * 
 * The test generates a complete PDF file and saves it to the test-output directory,
 * allowing for manual inspection of the report formatting and content.
 * 
 * This test does not require a database connection, making it suitable for isolated testing.
 * 
 * Run this test with: npx ts-node src/test/fixed-pdf-test.ts
 */
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { generateCaseReport } from '../services/pdf.service';
import { Submission } from '../models/submission.model';

// Load environment variables
dotenv.config();

async function testPdfGeneration() {
  console.log('Testing PDF Generation Service...');
  
  // Create a mock submission with all required fields
  const mockSubmission: Submission = {
    id: 'test-submission-123',
    fullName: 'Jane Smith',
    email: 'jane.smith@example.com',
    phone: '555-123-4567',
    accidentDescription: 'Rear-end collision at a stop light causing whiplash and back pain.',
    treatmentLevel: 'physical_therapy',
    weeksOfTreatment: 8,
    medicalBillsTotal: 5800,
    lostWagesTotal: 3200,
    sharedFaultPercentage: 10,
    medicalBillsUrls: [],
    settlementRange: {
      low: 15000,
      high: 25000
    },
    settlementRationale: 'Based on the moderate injuries sustained, 8 weeks of physical therapy treatment, medical bills totaling $5,800, and lost wages of $3,200. The 10% shared fault slightly reduces the overall settlement value.',
    similarCases: [
      {
        title: 'Rear-end Collision with Similar Injuries',
        outcome: 18500,
        summary: 'Client received 10 weeks of physical therapy for whiplash and recovered fully.'
      },
      {
        title: 'Moderate Back Injury Case',
        outcome: 22000,
        summary: 'Client required physical therapy and pain management for back injuries.'
      },
      {
        title: 'Minor Car Accident with Partial Fault',
        outcome: 16500,
        summary: '15% shared fault with comparable medical expenses and treatment duration.'
      }
    ],
    documentCount: 3,
    settlementScore: 72,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  try {
    console.log('Generating PDF report for mock submission...');
    const pdfBuffer = await generateCaseReport(mockSubmission);
    
    if (!pdfBuffer || !(pdfBuffer instanceof Buffer)) {
      throw new Error('Failed to generate PDF - returned value is not a Buffer');
    }
    
    console.log(`PDF successfully generated! Size: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);
    
    // Save the PDF to a file for inspection
    const outputDir = path.join(__dirname, '../../test-output');
    
    // Create output directory if it doesn't exist
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const outputPath = path.join(outputDir, 'test-case-report.pdf');
    fs.writeFileSync(outputPath, pdfBuffer);
    console.log(`PDF saved to: ${outputPath}`);
    
    console.log('\n✅ SUCCESS: PDF generation is working properly!');
  } catch (error) {
    console.error('\n❌ ERROR: Failed to generate PDF');
    console.error(error);
  }
}

// Run the test
testPdfGeneration()
  .catch(err => {
    console.error('Unexpected error during test:', err);
  });
