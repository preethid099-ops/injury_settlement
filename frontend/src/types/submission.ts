export type TreatmentLevel =
  | "none"
  | "urgent_care"
  | "primary_care"
  | "chiropractor"
  | "physical_therapy"
  | "specialist"
  | "surgery";

export interface SettlementRange {
  low: number;
  high: number;
}

export interface SimilarCase {
  title: string;
  outcome: number;
  summary: string;
}

export interface Document {
  id?: string;
  submissionId?: string;
  fileName: string;
  fileUrl: string;
  fileType?: string;
  createdAt?: Date;
}

export interface Submission {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  treatmentLevel: TreatmentLevel;
  weeksOfTreatment: number;
  medicalBillsTotal: number;
  lostWagesTotal: number;
  sharedFaultPercentage: number;
  settlementRange: SettlementRange;
  settlementRationale?: string;
  similarCases?: SimilarCase[];
  documentCount: number;
  settlementScore: number;
  createdAt: string;
  updatedAt?: string;
}

// Supabase returns columns in camelCase, this interface represents the raw data
export interface SupabaseSubmission {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  treatmentLevel: TreatmentLevel;
  weeksOfTreatment: number;
  medicalBillsTotal: number;
  lostWagesTotal: number;
  sharedFaultPercentage: number;
  settlementRange: SettlementRange;
  settlementRationale?: string;
  similarCases?: SimilarCase[];
  documentCount: number;
  settlementScore: number;
  createdAt: string;
  updatedAt?: string;
}

// Helper function to map Supabase data (already in camelCase)
export function mapSupabaseSubmission(data: SupabaseSubmission): Submission {
  return {
    id: data.id,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    treatmentLevel: data.treatmentLevel,
    weeksOfTreatment: data.weeksOfTreatment,
    medicalBillsTotal: data.medicalBillsTotal,
    lostWagesTotal: data.lostWagesTotal,
    sharedFaultPercentage: data.sharedFaultPercentage,
    settlementRange: data.settlementRange,
    settlementRationale: data.settlementRationale,
    similarCases: data.similarCases,
    documentCount: data.documentCount,
    settlementScore: data.settlementScore,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt
  };
}
