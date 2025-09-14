import dotenv from 'dotenv';

import { log } from './logger';
import { supabase } from './supabase';

dotenv.config();

// For Railway deployment, we use Supabase only
export const databaseType = 'supabase';

// Function to test Supabase connection
export async function connectDatabase(): Promise<void> {
  try {
     log.debug('Testing Supabase connection', { module: 'database', provider: 'supabase' });
    
    // Test Supabase connection
    const { error } = await supabase
      .from('products')
      .select('id')
      .limit(1);

    if (error) {
      log.warn('Supabase connection test warning', { module: 'database', error: error.message });
      log.info('Continuing - connection may work in production', { module: 'database' });
    } else {
      log.success('Supabase database connected successfully', { module: 'database' });
    }
  } catch (error) {
  log.error('Supabase connection error', { module: 'database', error: (error as Error).message });
    throw error;
  }
}

// Function to close database connection (not needed for Supabase)
export async function closeDatabaseConnection(): Promise<void> {
  log.debug('Supabase client closed (no explicit close needed)', { module: 'database' });
}

// Export supabase client as default
export default supabase;