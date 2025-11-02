"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSubmissions = getSubmissions;
exports.getSubmission = getSubmission;
exports.getSubmissionStats = getSubmissionStats;
const submission_service_1 = require("../services/submission.service");
/**
 * Get all submissions for the dashboard
 * This endpoint is used by the lawyer dashboard to display all submissions
 */
function getSubmissions(req, res, next) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const submissions = yield (0, submission_service_1.getAllSubmissions)();
            res.status(200).json({
                success: true,
                count: submissions.length,
                data: submissions
            });
        }
        catch (error) {
            next(error);
        }
    });
}
/**
 * Get a single submission by ID
 * This endpoint is used for viewing detailed information about a specific case
 */
function getSubmission(req, res, next) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const { id } = req.params;
            if (!id) {
                res.status(400).json({
                    success: false,
                    message: 'Please provide a submission ID'
                });
                return;
            }
            const submission = yield (0, submission_service_1.getSubmissionById)(id);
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
        }
        catch (error) {
            next(error);
        }
    });
}
/**
 * Get submission statistics for the dashboard
 * This endpoint provides aggregate data for the dashboard overview
 */
function getSubmissionStats(req, res, next) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const submissions = yield (0, submission_service_1.getAllSubmissions)();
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
            }, {});
            // Get recent submissions (last 7 days)
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            const recentSubmissions = submissions.filter(sub => new Date(sub.createdAt) >= sevenDaysAgo).length;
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
        }
        catch (error) {
            next(error);
        }
    });
}
