"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const submissions_controller_1 = require("../controllers/submissions.controller");
const router = express_1.default.Router();
/**
 * @route   GET /api/submissions
 * @desc    Get all submissions
 * @access  Private (should be protected in production)
 */
router.get('/', submissions_controller_1.getSubmissions);
/**
 * @route   GET /api/submissions/stats
 * @desc    Get submission statistics for dashboard
 * @access  Private (should be protected in production)
 */
router.get('/stats', submissions_controller_1.getSubmissionStats);
/**
 * @route   GET /api/submissions/:id
 * @desc    Get a single submission by ID
 * @access  Private (should be protected in production)
 */
router.get('/:id', submissions_controller_1.getSubmission);
exports.default = router;
