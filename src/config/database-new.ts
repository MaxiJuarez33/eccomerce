/**
 * Database Configuration and Initialization
 * Unified database access layer with dependency injection
 */

import * as dotenv from 'dotenv';

import { DatabaseFactory } from '../database/database.factory';
import { IDatabase, IAuthDatabase, IStorageDatabase } from '../interfaces/database.interface';

import { log } from './logger';

dotenv.config();

// Global database instances
let database: IDatabase | null = null;
let authDatabase: IAuthDatabase | null = null;
let storageDatabase: IStorageDatabase | null = null;

/**
 * Initialize the database connections
 */
export async function initializeDatabases(): Promise<void> {
  try {
    const config = DatabaseFactory.getDatabaseConfig();
    
      log.info('Initializing database', { module: 'database', provider: config.provider });
    
    // Initialize main database
    database = await DatabaseFactory.createDatabase(config);
    
    // Initialize auth database (might be the same instance for some providers)
    authDatabase = await DatabaseFactory.createAuthDatabase(config);
    
    // Initialize storage database (only for Supabase currently)
    if (config.provider === 'supabase') {
      storageDatabase = await DatabaseFactory.createStorageDatabase(config);
    }
    
      log.success('All databases initialized successfully', { module: 'database' });
  } catch (error) {
    log.error('Database initialization failed', { module: 'database', error: (error as Error).message });
    throw error;
  }
}

/**
 * Get the main database instance
 */
export function getDatabase(): IDatabase {
  if (!database) {
    throw new Error('Database not initialized. Call initializeDatabases() first.');
  }
  return database;
}

/**
 * Get the authentication database instance
 */
export function getAuthDatabase(): IAuthDatabase {
  if (!authDatabase) {
    throw new Error('Auth database not initialized. Call initializeDatabases() first.');
  }
  return authDatabase;
}

/**
 * Get the storage database instance
 */
export function getStorageDatabase(): IStorageDatabase {
  if (!storageDatabase) {
    throw new Error('Storage database not initialized or not supported by current provider.');
  }
  return storageDatabase;
}

/**
 * Close all database connections
 */
export async function closeDatabases(): Promise<void> {
  try {
    await DatabaseFactory.disconnectAll();
    database = null;
    authDatabase = null;
    storageDatabase = null;
     log.info('All database connections closed', { module: 'database' });
  } catch (error) {
  log.error('Error closing database connections', { module: 'database', error: (error as Error).message });
    throw error;
  }
}

/**
 * Test database connectivity
 */
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    if (!database) {
      await initializeDatabases();
    }
    
    const db = getDatabase();
    return await db.isHealthy();
  } catch (error) {
    log.error('Database health check failed', { module: 'database', error: (error as Error).message });
    return false;
  }
}

// Legacy exports for backward compatibility
export { getDatabase as default };

// Export the legacy supabase client for gradual migration
export const supabase = {
  // This will be dynamically assigned after initialization
  from: (table: string) => {
    const db = getDatabase();
    return {
      select: async (columns?: string) => {
        const result = await db.select(table, { select: columns });
        return { data: result.data, error: result.error };
      },
      insert: async (data: any) => {
        const result = await db.insert(table, data);
        return { data: result.data, error: result.error };
      },
      update: async () => {
        // Note: This requires filters to be set via chaining
        log.warn('Legacy update syntax detected. Use new database interface', { module: 'database' });
        return { data: null, error: { message: 'Use new database interface for updates' } };
      },
      delete: async () => {
        // Note: This requires filters to be set via chaining
          log.warn('Legacy delete syntax detected. Use new database interface', { module: 'database' });
        return { data: null, error: { message: 'Use new database interface for deletes' } };
      }
    };
  },
  auth: {
    signUp: async (credentials: any) => {
      const authDb = getAuthDatabase();
      return await authDb.signUp(credentials.email, credentials.password, credentials.options?.data);
    },
    signInWithPassword: async (credentials: any) => {
      const authDb = getAuthDatabase();
      return await authDb.signIn(credentials.email, credentials.password);
    },
    signOut: async () => {
      const authDb = getAuthDatabase();
      return await authDb.signOut('');
    },
  getUser: async () => {
      const authDb = getAuthDatabase();
      return await authDb.getUser('current');
    }
  },
  storage: {
    from: (bucket: string) => {
      const storageDb = getStorageDatabase();
      return {
        upload: async (path: string, file: any, options?: any) => {
          return await storageDb.uploadFile(bucket, path, file, options);
        },
        download: async (path: string) => {
          return await storageDb.downloadFile(bucket, path);
        },
        remove: async (paths: string[]) => {
          const promises = paths.map(path => storageDb.deleteFile(bucket, path));
          const results = await Promise.all(promises);
          return { data: results, error: null };
        },
        getPublicUrl: (path: string) => {
          return { data: { publicUrl: storageDb.getPublicUrl(bucket, path) } };
        },
        createSignedUrl: async (path: string, expiresIn: number) => {
          return await storageDb.getSignedUrl(bucket, path, expiresIn);
        }
      };
    }
  }
};
