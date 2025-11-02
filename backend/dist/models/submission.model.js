"use strict";
// models/Submission.ts
Object.defineProperty(exports, "__esModule", { value: true });
// ---------------------------------------------------------------
// // Define interfaces for the submission data structures
// export interface SubmissionBase {
//   id?: string;
//   fullName: string;
//   email: string;
//   phone: string; // Keep this as the form requires it
//   accidentDescription: string;
//   treatmentLevel: TreatmentLevel;
//   weeksOfTreatment: number;
//   medicalBillsTotal: number;
//   lostWagesTotal: number; // Necessary for settlement calculation
//   sharedFaultPercentage: number; // Necessary for settlement calculation
//   createdAt?: Date;
//   updatedAt?: Date; // Needed for the submission service
// }
// export interface Submission extends SubmissionBase {
//   medicalBillsUrls: string[];
//   otherDocumentsUrls: string[];
//   settlementRange: SettlementRange;
//   settlementRationale: string;
//   similarCases: SimilarCase[];
//   documentCount: number; // Needed for tracking documents
//   settlementScore: number;
// }
// export interface SettlementRange {
//   low: number;
//   high: number;
// }
// export interface SimilarCase {
//   title: string;
//   outcome: number;
//   summary: string;
// }
// export type TreatmentLevel = 
//   | 'none' 
//   | 'urgent_care' 
//   | 'primary_care' 
//   | 'chiropractor' 
//   | 'physical_therapy' 
//   | 'specialist' 
//   | 'surgery';
// // Type for Tally.so form submissions
// export interface TallySubmission {
//   eventId: string;
//   formId: string;
//   respondentId: string;
//   formName: string;
//   submissionId: string;
//   createdAt: string;
//   payload: {
//     fullName: string;
//     email: string;
//     phone: string;
//     accidentDescription: string;
//     treatmentLevel: string;
//     weeksOfTreatment: string;
//     medicalBillsTotal: string;
//     lostWagesTotal: string;
//     sharedFaultPercentage: string;
//     medicalBills?: { url: string }[];
//     otherDocuments?: { url: string }[];
//   };
// }
