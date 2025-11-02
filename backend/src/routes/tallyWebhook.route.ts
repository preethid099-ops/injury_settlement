import express from 'express';
import { handleTallyWebhook, simulateTallyWebhook } from '../controllers/tallyWebhook.controller';

const router = express.Router();

/**
 * @route   POST /api/webhook/tally
 * @desc    Handle webhook calls from Tally.so
 * @access  Public (secured by webhook secret)
 */
router.post('/', handleTallyWebhook);

/**
 * @route   POST /api/webhook/tally/test
 * @desc    Test endpoint for simulating a webhook call
 * @access  Public (for development and testing only)
 */
router.post('/test', simulateTallyWebhook);

export default router;
