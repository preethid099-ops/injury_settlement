import express from 'express';
import { getSubmissions, getSubmission, getSubmissionStats } from '../controllers/submissions.controller';

const router = express.Router();

/**
 * @route   GET /api/submissions
 * @desc    Get all submissions
 * @access  Private (should be protected in production)
 */
router.get('/', getSubmissions);

/**
 * @route   GET /api/submissions/stats
 * @desc    Get submission statistics for dashboard
 * @access  Private (should be protected in production)
 */
router.get('/stats', getSubmissionStats);

/**
 * @route   GET /api/submissions/:id
 * @desc    Get a single submission by ID
 * @access  Private (should be protected in production)
 */
router.get('/:id', getSubmission);

export default router;
