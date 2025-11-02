-- SQL Schema for Supabase Database

-- Create Submissions Table
CREATE TABLE IF NOT EXISTS submissions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  accident_description TEXT NOT NULL,
  treatment_level TEXT NOT NULL,
  weeks_of_treatment INTEGER NOT NULL,
  medical_bills_total NUMERIC NOT NULL,
  lost_wages_total NUMERIC NOT NULL,
  shared_fault_percentage INTEGER NOT NULL,
  medical_bills_urls TEXT[] DEFAULT '{}',
  other_documents_urls TEXT[] DEFAULT '{}',
  settlement_range JSONB NOT NULL,
  settlement_rationale TEXT NOT NULL,
  similar_cases JSONB[] NOT NULL,
  document_count INTEGER DEFAULT 0,
  settlement_score INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Index on Created At Date for Efficient Sorting
CREATE INDEX IF NOT EXISTS idx_submissions_created_at ON submissions(created_at DESC);

-- Create Documents Table for Document Analysis Results
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  analysis TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Index on Submission ID for Fast Document Lookups
CREATE INDEX IF NOT EXISTS idx_documents_submission_id ON documents(submission_id);

-- Comments on Tables and Columns for Documentation
COMMENT ON TABLE submissions IS 'Personal injury case submissions';
COMMENT ON TABLE documents IS 'Uploaded documents with analysis';
