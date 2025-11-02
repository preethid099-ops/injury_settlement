import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Validate required environment variables
if (!supabaseUrl || !supabaseKey) {
  console.error('Missing required Supabase environment variables');
  console.log('SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing');
  console.log('SUPABASE_KEY:', supabaseKey ? 'Set' : 'Missing');
}

// Create a Supabase client with additional options
const supabase = createClient(supabaseUrl || '', supabaseKey || '', {
  auth: {
    persistSession: false,
    autoRefreshToken: true
  },
  global: {
    headers: {
      'x-application-name': 'injury-settlement-dashboard'
    }
  }
});

// Test Supabase connection and log errors
(async function testConnection() {
  try {
    const { error } = await supabase.from('submissions').select('count', { count: 'exact', head: true });
    if (error) {
      console.error('Supabase connection test failed:', error);
    } else {
      console.log('Supabase connection successful');
    }
  } catch (err) {
    console.error('Error testing Supabase connection:', err);
  }
})();

export default supabase;

// Database schema information - matches backend
export const TABLES = {
  SUBMISSIONS: 'submissions',
  DOCUMENTS: 'documents',
  SIMILAR_CASES: 'similar_cases'
};
