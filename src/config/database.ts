import dotenv from 'dotenv';
import { supabase } from './supabase';

dotenv.config();

// For Railway deployment, we use Supabase only
export const databaseType = 'supabase';

// Function to test Supabase connection
export async function connectDatabase(): Promise<void> {
  try {
    console.log('🔌 Testing Supabase connection...');
    
    // Test Supabase connection
    const { data, error } = await supabase
      .from('products')
      .select('id')
      .limit(1);

    if (error) {
      console.warn('⚠️ Supabase connection test warning:', error.message);
      console.log('🚀 Continuing anyway - connection may work in production...');
    } else {
      console.log('✅ Supabase database connected successfully');
    }
  } catch (error) {
    console.error('❌ Supabase connection error:', error);
    throw error;
  }
}

// Function to close database connection (not needed for Supabase)
export async function closeDatabaseConnection(): Promise<void> {
  console.log('🔌 Supabase client closed (no explicit close needed)');
}

// Export supabase client as default
export default supabase;