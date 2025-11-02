# Minimal Implementation Guide

This guide explains the essential fields and components needed for a functional Personal Injury Settlement Evaluation System, focusing only on what's necessary to meet the core requirements.

## Essential Database Fields

### Submission Table

| Field                  | Type    | Required | Justification                                           |
|------------------------|---------|----------|--------------------------------------------------------|
| `id`                   | UUID    | Yes      | Primary key for record identification                   |
| `full_name`            | TEXT    | Yes      | Required for personalization in emails and reports      |
| `email`                | TEXT    | Yes      | Required to send the evaluation email                   |
| `phone`                | TEXT    | Yes      | Required as per Tally form requirements                 |
| `accident_description` | TEXT    | Yes      | Essential for LLM to generate appropriate evaluation    |
| `treatment_level`      | TEXT    | Yes      | Key factor in settlement calculation                    |
| `weeks_of_treatment`   | INTEGER | Yes      | Key factor in settlement calculation                    |
| `medical_bills_total`  | NUMERIC | Yes      | Key factor in settlement calculation                    |
| `lost_wages_total`     | NUMERIC | Yes      | Necessary for calculating lost wages factor in score    |
| `shared_fault_percentage` | INTEGER | Yes   | Necessary for adjusting settlement based on fault       |
| `settlement_range`     | JSONB   | Yes      | Stores the LLM output for the settlement range          |
| `settlement_rationale` | TEXT    | Yes      | Stores the LLM output for the rationale                 |
| `similar_cases`        | JSONB[] | Yes      | Stores the LLM output for similar cases                 |
| `settlement_score`     | INTEGER | Yes      | Calculated score for visualization in dashboard & PDF   |
| `created_at`           | TIMESTAMP | Yes    | Required for tracking submission dates                  |

### Supporting Fields for Document Handling

| Field                  | Type    | Required | Justification                                           |
|------------------------|---------|----------|--------------------------------------------------------|
| `medical_bills_urls`   | TEXT[]  | Yes      | For storing URLs to uploaded medical bills              |
| `other_documents_urls` | TEXT[]  | Yes      | For storing URLs to other uploaded documents            |
| `document_count`       | INTEGER | Yes      | For tracking document counts in the dashboard           |
| `updated_at`           | TIMESTAMP | Yes    | For tracking when records were last updated             |

## Why These Fields Are Necessary

1. **Basic Information Fields** (`full_name`, `email`, `phone`, `accident_description`):
   - These are required for basic identification and communication
   - The accident description is critical for the LLM to generate appropriate evaluations

2. **Injury Assessment Fields** (`treatment_level`, `weeks_of_treatment`, `medical_bills_total`):
   - These directly impact the settlement calculation
   - The OpenAI service uses these to determine settlement range and score

3. **Financial Impact Fields** (`lost_wages_total`, `shared_fault_percentage`):
   - Lost wages are an important component in personal injury settlements
   - Shared fault percentage is necessary to adjust the settlement amount based on comparative negligence

4. **Output Fields** (`settlement_range`, `settlement_rationale`, `similar_cases`, `settlement_score`):
   - These store the LLM-generated evaluation results
   - The settlement score provides a visual indicator for the dashboard and PDF report

5. **Document Handling Fields** (`medical_bills_urls`, `other_documents_urls`, `document_count`):
   - Required to fulfill the document upload and tracking requirement
   - Necessary for the lawyer dashboard to display document counts

## Minimalist Components

1. **Backend**:
   - Express server with TypeScript
   - Tally webhook endpoint
   - OpenAI integration for generating settlement evaluations
   - PDF generation with pdf-lib
   - Email sending via Resend
   - Supabase for data storage

2. **Frontend**:
   - Next.js dashboard with minimal UI components
   - Display of submission data in a table format
   - Basic settlement score visualization

## Core External Services Required

1. **Tally.so** - For form creation and webhook integration
2. **OpenAI** - For settlement evaluation generation
3. **Resend** - For sending emails with PDF reports
4. **Supabase** - For database and storage

## Test Implementation Steps

1. Create a Tally.so form with all required fields
2. Set up the Supabase database with the essential tables
3. Implement the Express backend with the core routes and services
4. Create a minimal Next.js dashboard to display submissions
5. Test the end-to-end flow with sample submissions

The implementation focuses on meeting the requirements efficiently while maintaining the core functionality needed for the Personal Injury Settlement Evaluation system.
