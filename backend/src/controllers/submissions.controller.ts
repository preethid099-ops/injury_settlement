import { Request, Response, NextFunction } from 'express';
import { getAllSubmissions, getSubmissionById } from '../services/submission.service';

/**
 * Get all submissions for the dashboard
 * This endpoint is used by the lawyer dashboard to display all submissions
 */
export async function getSubmissions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const submissions = await getAllSubmissions();
    
    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get a single submission by ID
 * This endpoint is used for viewing detailed information about a specific case
 */
export async function getSubmission(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Please provide a submission ID'
      });
      return;
    }
    
    const submission = await getSubmissionById(id);
    
    if (!submission) {
      res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
      return;
    }
    
    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get submission statistics for the dashboard
 * This endpoint provides aggregate data for the dashboard overview
 */
export async function getSubmissionStats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const submissions = await getAllSubmissions();
    
    // Calculate statistics
    const totalSubmissions = submissions.length;
    const avgSettlementLow = submissions.length > 0
      ? submissions.reduce((sum, sub) => sum + sub.settlementRange.low, 0) / totalSubmissions
      : 0;
    const avgSettlementHigh = submissions.length > 0
      ? submissions.reduce((sum, sub) => sum + sub.settlementRange.high, 0) / totalSubmissions
      : 0;
    const avgSettlementScore = submissions.length > 0
      ? submissions.reduce((sum, sub) => sum + sub.settlementScore, 0) / totalSubmissions
      : 0;
      
    // Get treatment level distribution
    const treatmentLevels = submissions.reduce((acc, sub) => {
      acc[sub.treatmentLevel] = (acc[sub.treatmentLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Get recent submissions (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentSubmissions = submissions.filter(sub => 
      new Date(sub.createdAt as Date) >= sevenDaysAgo
    ).length;
    
    res.status(200).json({
      success: true,
      data: {
        totalSubmissions,
        recentSubmissions,
        avgSettlementLow,
        avgSettlementHigh,
        avgSettlementScore,
        treatmentLevels
      }
    });
  } catch (error) {
    next(error);
  }
}
