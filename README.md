# Personal Injury Settlement Evaluation System

A comprehensive system for evaluating personal injury settlements that:
- Collects case details via a Tally.so form
- Processes data using AI to generate settlement evaluations
- Sends professional PDF reports via email
- Displays submissions in a lawyer dashboard with real-time updates

## Features

### Core Features
- **Data Collection**: Secure Tally.so form webhook integration
- **AI Evaluation**: Smart settlement range calculation using AI (Google Gemini)
- **Email Delivery**: Professional emails with detailed PDF reports via Resend
- **Lawyer Dashboard**: Real-time dashboard with case statistics and management tools

### Advanced Features
- **Interactive Settlement Score**: Visual scoring system with color-coded indicators
- **Smart Case Comparison**: Algorithm that finds truly comparable cases for more accurate evaluations
- **Document Analysis**: Extraction of key information from uploaded documents
- **Real-time Updates**: WebSockets for immediate dashboard updates when new submissions arrive
- **Enhanced PDF Reports**: Professional PDF generation with visual elements and case comparison

## Tech Stack

### Backend
- **Framework**: Express.js with TypeScript
- **AI Services**: Google Gemini for settlement evaluation
- **PDF Generation**: pdf-lib for professional report creation
- **Email Service**: Resend for reliable email delivery
- **Database & Storage**: Supabase for data and document storage
- **Real-time**: Socket.IO for live dashboard updates

### Frontend
- **Framework**: Next.js with TypeScript
- **Styling**: Tailwind CSS for responsive design
- **Real-time**: Socket.IO client for live updates
- **UI Components**: Custom dashboard components with responsive design

## Project Structure

```
/
├── backend/                      # Express backend
│   ├── src/
│   │   ├── config/               # Configuration files and database setup
│   │   ├── controllers/          # Route controllers for API endpoints
│   │   ├── middleware/           # Express middleware
│   │   ├── models/               # Data models and type definitions
│   │   ├── routes/               # API route definitions
│   │   ├── services/             # Business logic and external services
│   │   ├── utils/                # Utility functions and helpers
│   │   ├── test/                 # Test files and fixtures
│   │   └── index.ts              # Main application entry point
│   ├── package.json              # Backend dependencies
│   └── tsconfig.json             # TypeScript configuration
│
└── frontend/                     # Next.js frontend
    ├── src/
    │   ├── app/                  # Next.js app router pages and layouts
    │   ├── components/           # React components
    │   ├── lib/                  # Frontend libraries and utilities
    │   ├── types/                # TypeScript type definitions
    │   └── utils/                # Utility functions
    ├── public/                   # Static assets
    ├── package.json              # Frontend dependencies
    └── tsconfig.json             # TypeScript configuration
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Supabase account and project
- Google Gemini API key
- Resend API key
- Tally.so account

### Backend Setup

1. Clone the repository
   ```bash
   git clone <repository-url>
   cd personal-injury-settlement
   ```

2. Install backend dependencies
   ```bash
   cd backend
   npm install
   ```

3. Create a `.env` file in the backend directory with your credentials
   ```
   # Supabase Configuration
   SUPABASE_URL=your_supabase_url
   SUPABASE_KEY=your_supabase_anon_key

   # AI Service
   GEMINI_KEY=your_gemini_api_key

   # Resend Email Service
   RESEND_API_KEY=your_resend_api_key

   # Application Configuration
   PORT=3001
   NODE_ENV=development

   # External Services
   TALLY_WEBHOOK_SECRET=your_tally_webhook_secret
   ```

4. Start the backend development server
   ```bash
   npm run dev
   ```

5. For testing with external services (like Tally.so), expose your local server using ngrok
   ```bash
   ngrok http 3001
   ```
   
   This will generate a public URL (e.g., https://abc123.ngrok.io) that can be used as the webhook URL in Tally.so.

### Frontend Setup

1. Install frontend dependencies
   ```bash
   cd ../frontend
   npm install
   ```

2. Create a `.env.local` file in the frontend directory
   ```
   NEXT_PUBLIC_API_URL=http://localhost:3001
   ```

3. Start the frontend development server
   ```bash
   npm run dev
   ```

### Tally.so Form Setup

1. Create a form in Tally.so with the following fields:
   - Full Name (Text)
   - Email address (Email)
   - Phone number (Phone)
   - Accident Description (Text Area)
   - Treatment Level (Dropdown: None, Urgent Care, Primary Care, Chiropractor, Physical Therapy, Specialist, Surgery)
   - Weeks of Treatment (Number)
   - Medical bills total (USD) (Number)
   - Lost wages (USD) (Number)
   - Shared Fault % (0 - 100) (Number)
   - Upload medical bills (File Upload)

2. Configure the webhook in Tally.so settings:
   - Webhook URL: `https://your-ngrok-url/api/webhook/tally` (or your production URL)
   - Format: JSON
   - Add the webhook secret to your backend `.env` file

### API Setup

#### Gemini API
1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign up or log in with your Google account
3. Go to "API Keys" and create a new API key
4. Copy the key to your `.env` file as `GEMINI_KEY`

#### Supabase Setup
1. Create a new Supabase project at [supabase.com](https://supabase.com/)
2. Run the SQL script in `backend/src/config/supabase-schema.sql` to set up the database schema
3. Create a storage bucket named `injury-documents` for document uploads
4. Copy your Supabase URL and anon key to your `.env` file as `SUPABASE_URL` and `SUPABASE_KEY`

#### Resend Email API
1. Sign up at [resend.com](https://resend.com/)
2. Create a new API key
3. Copy the key to your `.env` file as `RESEND_API_KEY`

> **Important Testing Note for Emails:** 
>
> For testing purposes, use the same email address you signed up with in Resend as the recipient email in your Tally form submissions. This is because Resend's free tier has the following limitations:
>
> - You can only send emails TO the email address you used to create your Resend account
> - You can only send emails FROM your signup email or a verified domain
>
> If you want to send emails to different recipients in production:
> 1. Add and verify your own domain in the Resend dashboard
> 2. Set up the required DNS records (TXT, MX, DKIM)
> 3. Update the sender address in your code to use your domain (e.g., `notifications@yourdomain.com`)
>
> Domain verification is available on all Resend plans (including the free tier) and is required to send to any email address other than your signup email.

> **Note:** The project includes an `.env.example` file showing all required API keys. Copy this file to `.env` and fill in your actual API keys.

## Testing

### Available Test Commands

The project includes several test files to verify system functionality. Below are the commands to run each test:

```bash
# Document Format Test
# Tests conversion from Tally.so format to internal Document format
# No external dependencies required
cd backend && node src/test/document-format-test.js

# PDF Generation Test
# Tests PDF report creation with all required sections
# No external dependencies required
cd backend && npx ts-node src/test/fixed-pdf-test.ts

# Supabase Connection Test
# Verifies database connectivity and reads sample data
# Requires valid Supabase credentials in .env file
cd backend && node src/test/supabase-test.js
```

### Project Structure Notes

#### Build Output Directory

The `dist` directory contains compiled JavaScript files generated from TypeScript source files. When TypeScript code is compiled, it outputs JavaScript files that are used in production. The contents of this directory should not be manually edited as they are automatically generated during the build process.

These tests may fail if your database credentials are not configured correctly or if you're working in an environment without database access.

### Using ngrok for Tally.so Integration

For testing with the actual Tally.so form webhook:

1. Start your backend server: `npm run dev`
2. In a new terminal window, start ngrok: `ngrok http 3001`
3. Copy the https URL provided by ngrok
4. Set this URL as your webhook URL in Tally.so: `https://your-ngrok-url/api/webhook/tally`
5. Test your form by submitting it on Tally.so

## Security Best Practices

For production deployment, the following should be implemented:
- Authentication for the lawyer dashboard
- Proper CORS configuration
- Rate limiting for API endpoints
- Input validation
- Webhook signature validation
- Environment variable encryption
- Regular security audits

## API Usage with cURL

### Tally Webhook Simulation

```bash
# Simulate a Tally form submission webhook
curl -X POST \
  -H "Content-Type: application/json" \
  -H "x-tally-webhook-signature: 4c8b168a-94c5-4791-87d9-9d7f652c5212" \
  -d '{
    "eventName": "FORM_RESPONSE",
    "data": {
      "responseId": "abcd1234",
      "formId": "form123",
      "respondentId": "resp456",
      "fields": [
        {
          "key": "name",
          "label": "Full Name",
          "type": "TEXT",
          "value": "John Doe"
        },
        {
          "key": "email",
          "label": "Email address",
          "type": "EMAIL",
          "value": "john.doe@example.com"
        },
        {
          "key": "phone",
          "label": "Phone number",
          "type": "PHONE_NUMBER",
          "value": "5551234567"
        },
        {
          "key": "accident",
          "label": "Accident Description",
          "type": "TEXT",
          "value": "Rear-end collision at intersection"
        },
        {
          "key": "treatment",
          "label": "Treatment Level",
          "type": "DROPDOWN",
          "value": ["option123"],
          "options": [
            { "id": "option123", "text": "Physical Therapy" }
          ]
        },
        {
          "key": "weeks",
          "label": "Weeks of Treatment",
          "type": "NUMBER",
          "value": 8
        },
        {
          "key": "medical",
          "label": "Medical bills total (USD)",
          "type": "NUMBER",
          "value": 5000
        },
        {
          "key": "wages",
          "label": "Lost wages (USD)",
          "type": "NUMBER",
          "value": 2000
        },
        {
          "key": "fault",
          "label": "Shared Fault % (0 - 100)",
          "type": "NUMBER",
          "value": 20
        },
        {
          "key": "documents",
          "label": "Upload medical bills",
          "type": "FILE_UPLOAD",
          "value": [
            {
              "id": "file123",
              "name": "medical_bill.pdf",
              "url": "https://example.com/files/medical_bill.pdf",
              "mimeType": "application/pdf",
              "size": 245000
            }
          ]
        }
      ]
    }
  }' \
  http://localhost:3001/api/webhook/tally
```

### Get All Submissions

```bash
# Get a list of all submissions
curl -X GET \
  -H "Content-Type: application/json" \
  http://localhost:3001/api/submissions
```
