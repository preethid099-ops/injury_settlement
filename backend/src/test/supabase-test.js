/**
 * Supabase Connection Test
 * 
 * This script verifies the Supabase connection and checks if the database is accessible.
 * It attempts to read data from the database but does not try to write, to avoid schema issues.
 * 
 * Run with: node src/test/supabase-test.js
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Create a test function
async function testSupabaseConnection() {
  console.log('Testing Supabase connection...');
  
  // Log environment variables (partially masked for security)
  console.log('SUPABASE_URL:', process.env.SUPABASE_URL);
  console.log('SUPABASE_KEY (first 10 chars):', 
    process.env.SUPABASE_KEY ? process.env.SUPABASE_KEY.substring(0, 10) + '...' : 'not set');
  
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
    console.error('❌ Error: Supabase credentials not found in environment variables');
    console.log('Please ensure SUPABASE_URL and SUPABASE_KEY are defined in your .env file');
    return;
  }
  
  // Create Supabase client
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY,
    {
      auth: {
        persistSession: false
      }
    }
  );
  
  try {
    // Try simple query to verify connection
    console.log('Attempting to query the submissions table...');
    
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .limit(5);
      
    if (error) {
      console.error('❌ Error querying submissions table:', error);
      console.log('Possible reasons:');
      console.log('- Database credentials are incorrect');
      console.log('- The "submissions" table does not exist');
      console.log('- Network connectivity issues');
      return;
    }
    
    console.log('✅ Successfully connected to Supabase and queried submissions table:');
    console.log(`Found ${data.length} submissions`);
    
    if (data.length > 0) {
      console.log('\nSample submission data:');
      // Display first submission data but limit its output to prevent console flooding
      const sampleSubmission = data[0];
      console.log('ID:', sampleSubmission.id);
      console.log('Name:', sampleSubmission.fullName || sampleSubmission.full_name);
      console.log('Email:', sampleSubmission.email);
      console.log('Treatment Level:', sampleSubmission.treatmentLevel || sampleSubmission.treatment_level);
      
      // List available fields to help with schema debugging
      console.log('\nAvailable fields in submission object:');
      console.log(Object.keys(sampleSubmission).join(', '));
    } else {
      console.log('No submissions found in the database.');
    }
    
    console.log('\n✅ Supabase connection test completed successfully');
    
  } catch (error) {
    console.error('❌ Unexpected error during Supabase test:', error);
  }
}

// Run the test
console.log('Starting Supabase connection test...');
testSupabaseConnection()
  .then(() => {
    console.log('\nTest execution complete');
  })
  .catch(err => {
    console.error('❌ Error in testSupabaseConnection:', err);
  });
