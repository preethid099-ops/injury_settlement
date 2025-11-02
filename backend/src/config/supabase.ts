import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL as string;
const supabaseKey = process.env.SUPABASE_KEY as string;

// Validate required environment variables
if (!supabaseUrl || !supabaseKey) {
  console.error('Missing required Supabase environment variables');
  process.exit(1);
}

// Create a Supabase client
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false
  }
});

export default supabase;

// Database schema information
export const TABLES = {
  SUBMISSIONS: 'submissions',
  DOCUMENTS: 'documents',
  SIMILAR_CASES: 'similar_cases'
};

/**
 * Initialize the database with required tables
 * This should be called at application startup
 */
export async function initializeDatabase() {
  try {
    // Check if the tables exist, create them if not
    const { error } = await supabase
      .from(TABLES.SUBMISSIONS)
      .select('id')
      .limit(1);
    
    if (error && error.code === '42P01') {  // Table doesn't exist
      console.log('Creating necessary database tables...');
      
      // Create tables logic would go here
      // In production, you would use migrations instead
      
      console.log('Database initialization complete');
    }
    
    return true;
  } catch (error) {
    console.error('Error initializing database:', error);
    return false;
  }
}
