import { Request, Response, NextFunction } from 'express';
import { TallySubmission } from '../models/submission.model';
import { processSubmission, sendClientReport } from '../services/submission.service';
import { Server } from 'socket.io';

/**
 * Handle webhook calls from Tally.so
 * 
 * This function receives data from the Tally form, acknowledges receipt immediately,
 * and processes the submission asynchronously to prevent webhook timeouts.
 * 
 * @param req Express request object containing the Tally webhook payload
 * @param res Express response object
 * @param next Express next function
 */
export async function handleTallyWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    console.log('Received webhook from Tally');

    // Get the form submission data
    const tallyData = req.body.data as TallySubmission;
    const fields = tallyData.fields;
    
    // Validate fields
    if (fields.length === 0) {
      console.warn('⚠️ No fields found in Tally submission');
    }

    // Log field data for debugging purposes
    fields.forEach((f: any, idx: number) => {
      if (!f) {
        console.warn(`⚠️ Field at index ${idx} is undefined`);
      } else {
        console.log(`🧾 ${f.label}:`, f.value ?? 'No value');
      }
    });
    
    // Send an immediate acknowledgment to Tally
    // This prevents webhook timeouts for long-running processes
    res.status(200).json({ 
      received: true, 
      message: 'Webhook received, processing submission' 
    });
    
    // Process the submission asynchronously
    processSubmissionAsync(tallyData, req.app.get('io'));
    
  } catch (error) {
    console.error('Error processing Tally webhook:', error);
    // We've already sent a 200 response to Tally, so we log the error but don't pass it to next()
  }
}

/**
 * Process the submission asynchronously after responding to the webhook
 * 
 * This function handles the complete workflow:
 * 1. Process form data and calculate settlement
 * 2. Generate and send PDF report via email
 * 3. Notify the dashboard via Socket.IO about the new submission
 * 
 * @param tallyData The Tally form submission data
 * @param io Socket.IO server instance for real-time updates
 */
async function processSubmissionAsync(tallyData: TallySubmission, io?: Server): Promise<void> {
  try {
    // Process the form submission
    const submission = await processSubmission(tallyData);
    
    console.log('Submission processed successfully, generating report and sending email');
    
    // Generate PDF and send email
    const emailResult = await sendClientReport(submission);
    
    if (emailResult.success) {
      console.log('Email sent successfully to:', submission.email);
    } else {
      console.error('Failed to send email:', emailResult.error);
    }
    
    // Emit a socket event to notify connected dashboard clients about the new submission
    if (io) {
      io.emit('newSubmission', {
        id: submission.id,
        fullName: submission.fullName,
        createdAt: submission.createdAt,
        settlementScore: submission.settlementScore
      });
      
      console.log('Emitted newSubmission event via Socket.IO');
    }
    
  } catch (error) {
    console.error('Error in processSubmissionAsync:', error);
    // Error handling - in a production environment, you might want to
    // send a notification to admins or retry the process
  }
}

/**
 * Test endpoint for simulating a Tally webhook
 * 
 * This endpoint allows testing the full submission workflow without requiring
 * an actual Tally.so form submission. It's useful for development and testing.
 * 
 * @param req Express request object containing test submission data
 * @param res Express response object
 * @param next Express next function
 */
export async function simulateTallyWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const testData = req.body as TallySubmission;
    
    // Process the submission
    const submission = await processSubmission(testData);
    
    // Generate PDF and send email
    const emailResult = await sendClientReport(submission);
    
    // Emit socket event for real-time updates
    const io = req.app.get('io');
    if (io) {
      io.emit('newSubmission', {
        id: submission.id,
        fullName: submission.fullName,
        createdAt: submission.createdAt,
        settlementScore: submission.settlementScore
      });
    }
    
    // Respond with the result
    res.status(200).json({
      success: true,
      message: 'Test submission processed successfully',
      submission: {
        id: submission.id,
        fullName: submission.fullName,
        email: submission.email,
        settlementRange: submission.settlementRange,
        emailSent: emailResult.success
      }
    });
    
  } catch (error) {
    next(error);
  }
}
