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
exports.handleTallyWebhook = handleTallyWebhook;
exports.simulateTallyWebhook = simulateTallyWebhook;
const submission_service_1 = require("../services/submission.service");
/**
 * Handle webhook calls from Tally.so
 */
function handleTallyWebhook(req, res, next) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log('Received webhook from Tally');
            // Validate webhook signature if Tally provides one
            // For now we're skipping this step as it's not specified in the requirements
            // but in a real-world scenario, you would want to validate the webhook
            // Get the form submission data
            console.log(req.body);
            const tallyData = req.body.data;
            const fields = tallyData.fields;
            if (fields.length === 0) {
                console.warn('⚠️ No fields found in Tally submission');
            }
            // Loop through fields safely
            fields.forEach((f, idx) => {
                var _a, _b;
                if (!f) {
                    console.warn(`⚠️ Field at index ${idx} is undefined`);
                }
                else {
                    console.log(`🧾 ${f.title}:`, (_b = (_a = f.answer) === null || _a === void 0 ? void 0 : _a.value) !== null && _b !== void 0 ? _b : 'No value');
                }
            });
            // Safely get fields array
            // Send an immediate acknowledgment to Tally
            // This prevents webhook timeouts for long-running processes
            res.status(200).json({
                received: true,
                message: 'Webhook received, processing submission'
            });
            // Process the submission asynchronously
            processSubmissionAsync(tallyData, req.app.get('io'));
        }
        catch (error) {
            console.error('Error processing Tally webhook:', error);
            // We've already sent a 200 response to Tally, so we log the error but don't pass it to next()
        }
    });
}
/**
 * Process the submission asynchronously after responding to the webhook
 * This allows us to respond to Tally quickly while taking time for processing
 */
function processSubmissionAsync(tallyData, io) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log('Processing submission for:', tallyData);
            // Process the form submission
            const submission = yield (0, submission_service_1.processSubmission)(tallyData);
            console.log('Submission processed successfully, generating report and sending email');
            // Generate PDF and send email
            const emailResult = yield (0, submission_service_1.sendClientReport)(submission);
            if (emailResult.success) {
                console.log('Email sent successfully to:', submission.email);
            }
            else {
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
        }
        catch (error) {
            console.error('Error in processSubmissionAsync:', error);
            // Error handling - in a production environment, you might want to
            // send a notification to admins or retry the process
        }
    });
}
/**
 * Test endpoint for simulating a Tally webhook
 * This is useful for development and testing
 */
function simulateTallyWebhook(req, res, next) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const testData = req.body;
            // Process the submission
            const submission = yield (0, submission_service_1.processSubmission)(testData);
            // Generate PDF and send email
            const emailResult = yield (0, submission_service_1.sendClientReport)(submission);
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
        }
        catch (error) {
            next(error);
        }
    });
}
