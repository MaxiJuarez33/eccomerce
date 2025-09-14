/**
 * Database Factory - Creates database instances based on configuration
 */

import { IDatabase, IAuthDatabase, IStorageDatabase, DatabaseConfig, DatabaseProvider } from '../interfaces/database.interface';

export class DatabaseFactory {
  private static instance: IDatabase | null = null;
  private static authInstance: IAuthDatabase | null = null;
  private static storageInstance: IStorageDatabase | null = null;

  /**
   * Creates or returns the main database instance
   */
  static async createDatabase(config: DatabaseConfig): Promise<IDatabase> {
    if (this.instance) {
      return this.instance;
    }

    switch (config.provider) {
      case 'supabase': {
        const { SupabaseDatabase } = await import('./supabase.database');
        this.instance = new SupabaseDatabase(config);
        break;
      }
      case 'postgresql': {
        const { PostgreSQLDatabase } = await import('./postgresql.database');
        this.instance = new PostgreSQLDatabase(config);
        break;
      }
      case 'prisma': {
        throw new Error('Prisma provider not implemented yet');
      }
      default: {
        throw new Error(`Unsupported database provider: ${config.provider}`);
      }
    }

    if (this.instance) {
      await this.instance.connect();
      return this.instance;
    }
    
    throw new Error('Failed to create database instance');
  }

  /**
   * Creates or returns the authentication database instance
   */
  static async createAuthDatabase(config: DatabaseConfig): Promise<IAuthDatabase> {
    if (this.authInstance) {
      return this.authInstance;
    }

    switch (config.provider) {
      case 'supabase': {
        const { SupabaseDatabase } = await import('./supabase.database');
        this.authInstance = new SupabaseDatabase(config);
        break;
      }
      case 'postgresql': {
        const { PostgreSQLDatabase } = await import('./postgresql.database');
        this.authInstance = new PostgreSQLDatabase(config) as any;
        break;
      }
      default: {
        throw new Error(`Unsupported auth provider: ${config.provider}`);
      }
    }

    if (this.authInstance) {
      await this.authInstance.connect();
      return this.authInstance;
    }
    
    throw new Error('Failed to create auth database instance');
  }

  /**
   * Creates or returns the storage database instance
   */
  static async createStorageDatabase(config: DatabaseConfig): Promise<IStorageDatabase> {
    if (this.storageInstance) {
      return this.storageInstance;
    }

    switch (config.provider) {
      case 'supabase': {
        const { SupabaseDatabase } = await import('./supabase.database');
        this.storageInstance = new SupabaseDatabase(config);
        break;
      }
      default: {
        throw new Error(`Storage only supported with Supabase provider currently`);
      }
    }

    if (this.storageInstance) {
      await this.storageInstance.connect();
      return this.storageInstance;
    }
    
    throw new Error('Failed to create storage database instance');
  }

  /**
   * Creates database configuration from environment variables
   */
  static getDatabaseConfig(): DatabaseConfig {
    const provider = (process.env.DATABASE_PROVIDER || 'supabase') as DatabaseProvider;
    
    if (provider === 'supabase') {
      return {
        provider: 'supabase',
        supabaseUrl: process.env.DATABASE_URL || process.env.SUPABASE_URL!,
        supabaseKey: process.env.DATABASE_API_KEY || process.env.SUPABASE_ANON_KEY!
      };
    } else if (provider === 'postgresql') {
      return {
        provider: 'postgresql',
        connectionString: process.env.DATABASE_URL,
        host: process.env.DATABASE_HOST || 'localhost',
        port: parseInt(process.env.DATABASE_PORT || '5432'),
        database: process.env.DATABASE_NAME || 'ecommerce',
        username: process.env.DATABASE_USER || 'postgres',
        password: process.env.DATABASE_PASSWORD || '',
        ssl: process.env.DATABASE_SSL === 'true'
      };
    } else {
      throw new Error(`Unsupported database provider in environment: ${provider}`);
    }
  }

  /**
   * Reset instances (useful for testing)
   */
  static reset(): void {
    this.instance = null;
    this.authInstance = null;
    this.storageInstance = null;
  }

  /**
   * Disconnect all instances
   */
  static async disconnectAll(): Promise<void> {
    const promises = [];
    
    if (this.instance) {
      promises.push(this.instance.disconnect());
    }
    
    if (this.authInstance && this.authInstance !== this.instance) {
      promises.push(this.authInstance.disconnect());
    }
    
    if (this.storageInstance) {
      promises.push(this.storageInstance.disconnect());
    }
    
    await Promise.all(promises);
    this.reset();
  }
}