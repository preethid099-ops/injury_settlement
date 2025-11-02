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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.callLLM = callLLM;
exports.generateSettlementEvaluation = generateSettlementEvaluation;
exports.analyzeDocumentText = analyzeDocumentText;
const dotenv_1 = __importDefault(require("dotenv"));
const genai_1 = require("@google/genai");
// Load environment variables
dotenv_1.default.config();
// Create OpenAI client
// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY,
// });
// Treatment severity mapping for scoring algorithm
const treatmentSeverityMap = {
    'none': 0,
    'urgent_care': 3,
    'primary_care': 2,
    'chiropractor': 2,
    'physical_therapy': 3,
    'specialist': 4,
    'surgery': 5
};
function callLLM(systemPrompt, userPrompt) {
    return __awaiter(this, void 0, void 0, function* () {
        // try {
        //   // Combine system and user prompts
        //   const prompt = `${systemPrompt}\n\nUser: ${userPrompt}\nAssistant (JSON only):`;
        //   const response = await fetch("http://localhost:11434/api/generate", {
        //     method: "POST",
        //     headers: { "Content-Type": "application/json" },
        //     body: JSON.stringify({
        //       model: "mistral",   // Replace with your Ollama model
        //       prompt: prompt,
        //       stream: false
        //     }),
        //   });
        //   const data = await response.json();
        //   console.log(data);
        //   // Ollama returns generated text in data.response
        //   const content = data.response?.trim();
        //   if (!content) throw new Error("No response from Ollama");
        //   // Parse JSON from the generated content
        //   // const evaluation: EvaluationResult = JSON.parse(content);
        //   // return evaluation;
        //   return content;
        // } catch (error) {
        //   console.error("Error generating evaluation:", error);
        //   throw error;
        // }
        // const response = await openai.chat.completions.create({
        //     model: "gpt-3.5-turbo",
        //     messages: [
        //       { role: "system", content: systemPrompt },
        //       { role: "user", content: userPrompt }
        //     ],
        //     response_format: { type: "json_object" },
        //     temperature: 0.5,
        //   });
        //   const content = response.choices[0].message.content;
        //   if (!content) throw new Error('No response from OpenAI');
        const ai = new genai_1.GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        // Create the model
        const response = yield ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: [
                { text: systemPrompt },
                { text: userPrompt }
            ]
        });
        return response.text;
    });
}
/**
 * Generate settlement evaluation using OpenAI
 */
function generateSettlementEvaluation(submissionData) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Calculate settlement score (0-100) based on injury severity
            const settlementScore = calculateSettlementScore(submissionData);
            // Prepare system prompt
            const systemPrompt = `You are a legal assistant specializing in personal injury cases. 
You will evaluate a personal injury case and provide:
1. A settlement range (low and high estimates in USD)
2. A short rationale explaining the estimate (2-3 sentences)
3. 3 similar cases the law firm has won (with title, outcome amount, and a brief summary)

Make your evaluation based on:
- Treatment level (none, urgent care, primary care, chiropractor, physical therapy, specialist, surgery)
- Duration of treatment in weeks
- Total medical bills
- Lost wages
- Shared fault percentage

Be realistic but optimistic in your assessment. Similar cases should be relevant to the injury type and settlement amount.`;
            // Prepare user prompt with case details
            const userPrompt = `Please evaluate this personal injury case:
    
Full name: ${submissionData.fullName}
Accident description: ${submissionData.accidentDescription}
Treatment level: ${submissionData.treatmentLevel}
Weeks of treatment: ${submissionData.weeksOfTreatment}
Medical bills total: $${submissionData.medicalBillsTotal}
Lost wages total: $${submissionData.lostWagesTotal}
Shared fault percentage: ${submissionData.sharedFaultPercentage}%

Provide your response as a JSON object with these fields:
- settlementRange: { low: number, high: number }
- settlementRationale: string
- similarCases: array of { title: string, outcome: number, summary: string }`;
            // Call OpenAI API
            // Parse the JSON response
            // const response = await openai.chat.completions.create({
            //   model: "gpt-3.5-turbo",
            //   messages: [
            //     { role: "system", content: systemPrompt },
            //     { role: "user", content: userPrompt }
            //   ],
            //   response_format: { type: "json_object" },
            //   temperature: 0.5,
            // });
            // const content = response.choices[0].message.content;
            // if (!content) throw new Error('No response from OpenAI');
            const content = yield callLLM(systemPrompt, userPrompt);
            const evaluationResult = JSON.parse(content);
            // Make sure we have all expected fields
            if (!evaluationResult.settlementRange || !evaluationResult.settlementRationale || !evaluationResult.similarCases) {
                throw new Error('Invalid response structure from OpenAI');
            }
            return {
                settlementRange: evaluationResult.settlementRange,
                settlementRationale: evaluationResult.settlementRationale,
                similarCases: evaluationResult.similarCases,
                settlementScore
            };
        }
        catch (error) {
            console.error('Error generating settlement evaluation:', error);
            // Provide fallback data in case of API failure
            return {
                settlementRange: { low: 10000, high: 50000 },
                settlementRationale: "Based on the information provided, this appears to be a standard personal injury case. The evaluation considers medical bills, treatment duration, and shared fault percentage.",
                similarCases: [
                    { title: "Slip and Fall Injury", outcome: 25000, summary: "Client suffered minor injuries requiring physical therapy." },
                    { title: "Car Accident Case", outcome: 35000, summary: "Whiplash injury with 3 months of treatment." },
                    { title: "Workplace Injury", outcome: 40000, summary: "Back injury requiring specialist consultation." }
                ],
                settlementScore: calculateSettlementScore(submissionData)
            };
        }
    });
}
/**
 * Calculate settlement score based on injury severity factors
 * Returns a score from 0-100
 */
function calculateSettlementScore(data) {
    // Get severity score for treatment level (0-5)
    const treatmentSeverity = treatmentSeverityMap[data.treatmentLevel] || 1;
    // Treatment duration factor (0-10)
    const durationFactor = Math.min(10, data.weeksOfTreatment / 5);
    // Medical bills factor (0-40)
    const medicalBillsFactor = Math.min(40, (data.medicalBillsTotal / 10000) * 20);
    // Lost wages factor (0-20)
    const lostWagesFactor = Math.min(20, (data.lostWagesTotal / 5000) * 10);
    // Fault reduction
    const faultReduction = data.sharedFaultPercentage;
    // Calculate total score (0-100)
    let score = (treatmentSeverity * 5) + durationFactor + medicalBillsFactor + lostWagesFactor;
    // Apply fault reduction
    score = Math.max(0, score * (1 - (faultReduction / 100)));
    return Math.round(score);
}
/**
 * Analyze document text to extract relevant information
 * This enhances the settlement evaluation with data from uploaded documents
 */
function analyzeDocumentText(documentText) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const systemPrompt = "You are a document analysis expert. Extract key information from medical documents and bills that might be relevant for a personal injury settlement case.";
            const userPrompt = `Extract key information from this document: ${documentText.substring(0, 1500)}... (truncated)`;
            const response = yield callLLM(systemPrompt, userPrompt);
            // const response = await openai.chat.completions.create({
            //   model: "gpt-3.5-turbo",
            //   messages: [
            //     { 
            //       role: "system", 
            //       content: "You are a document analysis expert. Extract key information from medical documents and bills that might be relevant for a personal injury settlement case." 
            //     },
            //     { 
            //       role: "user", 
            //       content: `Extract key information from this document: ${documentText.substring(0, 1500)}... (truncated)` 
            //     }
            //   ],
            //   temperature: 0.3,
            // });
            return {
                // analysis: response.choices[0].message.content,
                analysis: response,
                success: true
            };
        }
        catch (error) {
            console.error('Error analyzing document text:', error);
            return {
                analysis: "Could not analyze document content",
                success: false
            };
        }
    });
}
