/**
 * @file Defines the data models used throughout the application
 * 
 * This file contains TypeScript interfaces and types for:
 * - Submission data
 * - Settlement calculations
 * - Document handling
 * - Tally.so form integration
 */

// ------------------------
// Core Submission Types
// ------------------------

/**
 * Possible treatment levels for an injury
 * Used for categorizing cases and finding similar cases
 */
export type TreatmentLevel =
  | "none"
  | "urgent_care"
  | "primary_care"
  | "chiropractor"
  | "physical_therapy"
  | "specialist"
  | "surgery";

/**
 * Settlement range with low and high estimates
 */
export interface SettlementRange {
  low: number;
  high: number;
}

/**
 * Similar case reference for comparison
 */
export interface SimilarCase {
  title: string;
  outcome: number;
  summary: string;
}

/**
 * Document metadata for uploaded files
 */
export interface Document {
  id?: string;
  submission_id?: string;
  file_name: string;
  file_url: string;
  file_type?: string;
  created_at?: Date;
}

/**
 * Base submission fields
 * These are the core fields required for every submission
 */
export interface SubmissionBase {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  accidentDescription: string;
  treatmentLevel: TreatmentLevel;
  weeksOfTreatment: number;
  medicalBillsTotal: number;
  lostWagesTotal: number;
  sharedFaultPercentage: number;
  createdAt?: Date;
  updatedAt?: Date;
  medicalBillsUrls: Document[];
}

/**
 * Complete submission with evaluation results
 * Extends the base submission with AI-generated evaluation data
 */
export interface Submission extends SubmissionBase {
  settlementRange: SettlementRange;
  settlementRationale: string;
  similarCases: SimilarCase[];
  documentCount: number;
  settlementScore: number;
}

// ------------------------
// Tally Webhook Types
// ------------------------

/**
 * Individual field from a Tally.so form submission
 */
export interface TallySubmissionField {
  key: string;
  label: string;
  type: string;
  value: any;
  options?: any;
}

/**
 * Complete Tally.so form submission
 */
export interface TallySubmission {
  formId: string;
  respondentId: string;
  formName: string;
  submissionId: string;
  createdAt: string;
  fields: TallySubmissionField[];
}
