"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const tallyWebhook_controller_1 = require("../controllers/tallyWebhook.controller");
const router = express_1.default.Router();
/**
 * @route   POST /api/webhook/tally
 * @desc    Handle webhook calls from Tally.so
 * @access  Public (secured by webhook secret)
 */
router.post('/', tallyWebhook_controller_1.handleTallyWebhook);
/**
 * @route   POST /api/webhook/tally/test
 * @desc    Test endpoint for simulating a webhook call
 * @access  Public (for development and testing only)
 */
router.post('/test', tallyWebhook_controller_1.simulateTallyWebhook);
exports.default = router;
