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
exports.extractTextFromPDF = extractTextFromPDF;
exports.processDocument = processDocument;
const pdfjsLib = __importStar(require("pdfjs-dist"));
const openai_service_1 = require("./openai.service");
const supabase_1 = __importDefault(require("../config/supabase"));
const stream_1 = require("stream");
/**
 * Extract text from a PDF buffer
 */
function extractTextFromPDF(pdfBuffer) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Load PDF data
            const loadingTask = pdfjsLib.getDocument({ data: pdfBuffer });
            const pdf = yield loadingTask.promise;
            let fullText = '';
            // Extract text from each page
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = yield pdf.getPage(i);
                const content = yield page.getTextContent();
                const strings = content.items.map((item) => item.str);
                fullText += strings.join(' ') + '\n';
            }
            return fullText;
        }
        catch (error) {
            console.error('Error extracting text from PDF:', error);
            return '';
        }
    });
}
/**
 * Process and analyze a document
 * This extracts text from PDFs and then analyzes it
 */
function processDocument(fileBuffer, fileName, submissionId) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Extract text from the document if it's a PDF
            let documentText = '';
            if (fileName.toLowerCase().endsWith('.pdf')) {
                documentText = yield extractTextFromPDF(fileBuffer);
            }
            else {
                documentText = 'Non-PDF document (text extraction not supported)';
            }
            // Analyze document text if available
            let analysis = '';
            if (documentText && documentText.length > 0) {
                const result = yield (0, openai_service_1.analyzeDocumentText)(documentText);
                analysis = result.analysis || '';
            }
            // Upload file to Supabase storage
            const fileExt = fileName.split('.').pop();
            const fileKey = `${submissionId}/${Date.now()}.${fileExt}`;
            const filePath = `documents/${fileKey}`;
            // Convert buffer to readable stream
            const stream = new stream_1.Readable();
            stream.push(fileBuffer);
            stream.push(null);
            // Upload to Supabase
            const { data, error } = yield supabase_1.default.storage
                .from('injury-documents')
                .upload(filePath, fileBuffer, {
                contentType: getContentType(fileExt || ''),
                cacheControl: '3600',
                upsert: false
            });
            if (error) {
                console.error('Error uploading document to storage:', error);
                throw new Error('Failed to upload document');
            }
            // Get public URL for the uploaded file
            const { data: urlData } = supabase_1.default.storage
                .from('injury-documents')
                .getPublicUrl(filePath);
            return {
                url: urlData.publicUrl,
                analysis
            };
        }
        catch (error) {
            console.error('Error processing document:', error);
            throw error;
        }
    });
}
/**
 * Get content type based on file extension
 */
function getContentType(fileExt) {
    const contentTypes = {
        'pdf': 'application/pdf',
        'png': 'image/png',
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'gif': 'image/gif',
        'doc': 'application/msword',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    return contentTypes[fileExt.toLowerCase()] || 'application/octet-stream';
}
