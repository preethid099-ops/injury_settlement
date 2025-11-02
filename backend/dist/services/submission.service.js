"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadTallyFile = uploadTallyFile;
exports.getFieldValue = getFieldValue;
exports.processSubmission = processSubmission;
exports.sendClientReport = sendClientReport;
exports.getAllSubmissions = getAllSubmissions;
exports.getSubmissionById = getSubmissionById;
const supabase_1 = __importStar(require("../config/supabase"));
const openai_service_1 = require("./openai.service");
const pdf_service_1 = require("./pdf.service");
const email_service_1 = require("./email.service");
const node_fetch_1 = __importDefault(require("node-fetch"));
/**
 * Process a new submission from Tally
 */
function uploadTallyFile(url, folder) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        try {
            const res = yield (0, node_fetch_1.default)(url);
            if (!res.ok)
                return null;
            const buffer = Buffer.from(yield res.arrayBuffer());
            const name = `${folder}/${Date.now()}_${((_a = url.split('/').pop()) === null || _a === void 0 ? void 0 : _a.split('?')[0]) || 'file'}`;
            const { error } = yield supabase_1.default.storage.from('injury-documents').upload(name, buffer, { upsert: true });
            console.log(error);
            if (error)
                return null;
            return supabase_1.default.storage.from('injury-documents').getPublicUrl(name).data.publicUrl;
        }
        catch (_b) {
            console.log("error");
            return null;
        }
    });
}
// Get a field value by title from Tally payload
function getFieldValue(payload, fieldTitle) {
    const field = payload.fields.find(f => f.label === fieldTitle);
    if (!field)
        return undefined; // return undefined if field is missing
    if (field.type === "FILE_UPLOAD") {
        // Return array of file objects if available
        return Array.isArray(field.value) ? field.value : [];
    }
    else {
        // Wrap normal string/number in an array
        return field.value !== undefined && field.value !== null ? [field.value] : [];
    }
}

function processSubmission(tallyData) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Extract and convert submission data from Tally format
            const submissionData = {
                fullName: getFieldValue(tallyData, "Full Name"),
                email: getFieldValue(tallyData, "Email address"),
                phone: getFieldValue(tallyData, "Phone number"),
                accidentDescription: getFieldValue(tallyData, "Accident Description"),
                treatmentLevel: getFieldValue(tallyData, "Treatment Level") || "none",
                weeksOfTreatment: Number(getFieldValue(tallyData, "Weeks of Treatment")) || 0,
                medicalBillsTotal: Number(getFieldValue(tallyData, "Medical bills total (USD)&nbsp;")) || 0,
                lostWagesTotal: Number(getFieldValue(tallyData, "Lost wages (USD)")) || 0,
                sharedFaultPercentage: Number(getFieldValue(tallyData, "Shared Fault % (0 - 100)")) || 0,
                medicalBillsUrls: (getFieldValue(tallyData, "Upload medical bills") || []).map((f) => ({
                    file_name: f.name,
                    file_url: f.url,
                    file_type: f.mimeType,
                    created_at: new Date()
                })),
                createdAt: new Date()
            };
            // Test code - Uncommented for debugging
            tallyData.fields.forEach((f) => {
                if (f.type === "FILE_UPLOAD" && Array.isArray(f.value)) {
                    console.log(`Field: ${f.label || f.key || "Unknown"}`);
                    f.value.forEach((file, i) => {
                        console.log(`File ${i + 1}:`, file);
                    });
                }
            });
            
            const medicalBillsDocuments = submissionData.medicalBillsUrls;

            const supabaseUrls = yield Promise.all(medicalBillsDocuments.map(doc => uploadTallyFile(doc.file_url, 'medical-bills')));
            console.log("Supabase urls");
            console.log(supabaseUrls);
            const validUrlsWithIndex = supabaseUrls
                .map((url, index) => ({ url, index }))
                .filter((item) => item.url !== null);
            if (validUrlsWithIndex.length > 0) {
                validUrlsWithIndex.forEach(({ url, index }) => {
                    medicalBillsDocuments[index].file_url = url;
                });
            }
            
            // Get settlement evaluation from OpenAI
            const evaluationResult = yield (0, openai_service_1.generateSettlementEvaluation)(submissionData);
            // Create the full submission object
            const submission = Object.assign(Object.assign({}, submissionData), { settlementRange: evaluationResult.settlementRange, settlementRationale: evaluationResult.settlementRationale, similarCases: evaluationResult.similarCases, documentCount: 0, settlementScore: evaluationResult.settlementScore, updatedAt: new Date() });
            // Insert submission into Supabase
            const { data, error } = yield supabase_1.default
                .from(supabase_1.TABLES.SUBMISSIONS)
                .insert([submission])
                .select()
                .single();
            if (error) {
                console.error('Error inserting submission:', error);
                throw new Error('Failed to save submission');
            }
            const submissionId = data.id;
            submission.id = submissionId;
            submission.documentCount = submission.medicalBillsUrls.length;
            // Insert medical bill documents into the documents table
            if (submission.medicalBillsUrls.length > 0) {
                const medicalBillDocuments = submission.medicalBillsUrls.map(doc => ({
                    submission_id: submissionId,
                    file_name: doc.file_name,
                    file_url: doc.file_url,
                    file_type: doc.file_type || 'application/octet-stream',
                    created_at: new Date()
                }));
                const { error: medicalBillsError } = yield supabase_1.default
                    .from(supabase_1.TABLES.DOCUMENTS)
                    .insert(medicalBillDocuments);
                if (medicalBillsError) {
                    console.error('Error inserting medical bill documents:', medicalBillsError);
                }
            }
            // Update submission with document URLs
            yield supabase_1.default
                .from(supabase_1.TABLES.SUBMISSIONS)
                .update({
                documentCount: submission.documentCount,
                updatedAt: new Date()
            })
                .eq('id', submissionId);
            console.log("Final submission object with documents:");
            console.log(JSON.stringify(submission, null, 2));
            return submission;
        }
        catch (error) {
            console.error('Error processing submission:', error);
            throw error;
        }
    });
}
/**
 * Generate PDF report and send email to client
 */
function sendClientReport(submission) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Generate PDF report
            const pdfBuffer = yield (0, pdf_service_1.generateCaseReport)(submission);
            // Send email with PDF attachment
            const emailResult = yield (0, email_service_1.sendSettlementEmail)(submission, pdfBuffer);
            return { success: emailResult.success, error: emailResult.error };
        }
        catch (error) {
            console.error('Error sending client report:', error);
            return { success: false, error };
        }
    });
}
/**
 * Get all submissions for the lawyer dashboard
 */
function getAllSubmissions() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const { data, error } = yield supabase_1.default
                .from(supabase_1.TABLES.SUBMISSIONS)
                .select('*')
                .order('createdAt', { ascending: false });
            if (error) {
                console.error('Error fetching submissions:', error);
                throw error;
            }
            return data;
        }
        catch (error) {
            console.error('Error in getAllSubmissions:', error);
            throw error;
        }
    });
}
/**
 * Get a single submission by ID
 */
function getSubmissionById(id) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const { data, error } = yield supabase_1.default
                .from(supabase_1.TABLES.SUBMISSIONS)
                .select('*')
                .eq('id', id)
                .single();
            if (error) {
                console.error('Error fetching submission by ID:', error);
                return null;
            }
            return data;
        }
        catch (error) {
            console.error('Error in getSubmissionById:', error);
            return null;
        }
    });
}

