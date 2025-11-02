import { Resend } from 'resend';
import dotenv from 'dotenv';
import { Submission } from '../models/submission.model';

// Load environment variables
dotenv.config();

// Create Resend client
const resend = new Resend(process.env.RESEND_API_KEY);

// Default booking link
const BOOKING_LINK = process.env.BOOKING_LINK || 'https://calendly.com/your-law-firm';

/**
 * Send email with settlement evaluation to client
 */
export async function sendSettlementEmail(
  submission: Submission,
  pdfBuffer: Buffer
): Promise<{ success: boolean; messageId?: string; error?: any }> {
  try {
    const { fullName, email, settlementRange, similarCases } = submission;
    
    // Format settlement range
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    };
    
    const estimateLow = formatCurrency(settlementRange.low);
    const estimateHigh = formatCurrency(settlementRange.high);
    
    // Generate similar cases section for email
    const similarCasesHtml = similarCases.map(caseInfo => {
      return `
        <li><strong>${caseInfo.title}</strong> — settled for ${formatCurrency(caseInfo.outcome)} (${caseInfo.summary})</li>
      `;
    }).join('');
    
    // Build email HTML
    const emailHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Your Personal Injury Case Estimate</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #213b94;
            color: white;
            padding: 20px;
            text-align: center;
            border-radius: 5px 5px 0 0;
          }
          .content {
            padding: 20px;
            border: 1px solid #e1e1e1;
            border-top: none;
            border-radius: 0 0 5px 5px;
          }
          .estimate {
            font-size: 24px;
            color: #213b94;
            text-align: center;
            margin: 20px 0;
          }
          ul {
            padding-left: 20px;
          }
          .footer {
            margin-top: 30px;
            font-size: 14px;
            color: #666;
            text-align: center;
            border-top: 1px solid #e1e1e1;
            padding-top: 20px;
          }
          .button {
            display: inline-block;
            background-color: #4CAF50;
            color: white;
            padding: 12px 20px;
            text-align: center;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Personal Injury Case Estimate</h1>
        </div>
        <div class="content">
          <p>Hi ${fullName},</p>
          
          <p>Thank you for sharing details about your accident. Based on the information you provided, our estimated settlement range is:</p>
          
          <div class="estimate">${estimateLow} – ${estimateHigh}</div>
          
          <p>Here are some similar cases our firm has successfully handled:</p>
          
          <ul>
            ${similarCasesHtml}
          </ul>
          
          <p>Please reference the attached PDF for a deeper dive into your case and detailed breakdowns of these examples.</p>
          
          <p>Our legal team will review your case in more detail. Please book a consultation so we can discuss your situation:</p>
          
          
          <p>Every case is unique, so treat this as an initial estimate only. We've shared your information with the attorney, and they're looking forward to speaking with you soon.</p>
          
          <p>Best,<br>Law Firm Team</p>
        </div>
        <div class="footer">
          <p>This email is confidential and may contain privileged information. If you are not the intended recipient, please notify us immediately.</p>
        </div>
      </body>
    </html>
    `;
    
    // Send email with attachment
    const { data, error } = await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: [email],
      subject: 'Your Personal Injury Case Estimate',
      html: emailHtml,
      attachments: [
        {
          filename: `${fullName.replace(/\s+/g, '_')}_Settlement_Evaluation.pdf`,
          content: pdfBuffer.toString('base64')
        }
      ]
    });

    if (error) {
      console.error('Error sending email:', error);
      return { success: false, error };
    }

    console.log('Email sent successfully:', data?.id);
    return { success: true, messageId: data?.id };

  } catch (error) {
    console.error('Error in sendSettlementEmail:', error);
    return { success: false, error };
  }
}
