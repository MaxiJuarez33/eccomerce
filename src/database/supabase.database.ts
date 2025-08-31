/**
 * Supabase Database Implementation
 * Adapts Supabase client to the generic database interface
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { 
  IDatabase, 
  IAuthDatabase, 
  IStorageDatabase, 
  DatabaseConfig, 
  DatabaseResponse, 
  DatabaseError,
  QueryOptions,
  QueryFilter,
  MutationOptions 
} from '../interfaces/database.interface';

export class SupabaseDatabase implements IDatabase, IAuthDatabase, IStorageDatabase {
  private client: SupabaseClient;
  private config: DatabaseConfig;

  constructor(config: DatabaseConfig) {
    this.config = config;
    
    if (!config.supabaseUrl || !config.supabaseKey) {
      throw new Error('Supabase URL and API Key are required');
    }

    this.client = createClient(config.supabaseUrl, config.supabaseKey);
  }

  async connect(): Promise<void> {
    // Supabase doesn't require explicit connection, but we can test it
    try {
      const { error } = await this.client.from('users').select('id').limit(1);
      if (error && error.code !== '42P01') { // Ignore "relation does not exist" for empty DBs
        console.warn('⚠️ Supabase connection test warning:', error.message);
      }
      console.log('✅ Supabase database connected successfully');
    } catch (error) {
      console.error('❌ Supabase connection error:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    // Supabase doesn't require explicit disconnection
    console.log('🔌 Supabase client closed (no explicit close needed)');
  }

  async isHealthy(): Promise<boolean> {
    try {
      const { error } = await this.client.from('users').select('id').limit(1);
      return !error || error.code === '42P01'; // OK if table doesn't exist
    } catch {
      return false;
    }
  }

  // Basic CRUD operations
  async select<T = any>(table: string, options?: QueryOptions): Promise<DatabaseResponse<T[]>> {
    try {
      let query = this.client.from(table).select(options?.select || '*');

      // Apply filters
      if (options?.filters) {
        for (const filter of options.filters) {
          query = this.applyFilter(query, filter);
        }
      }

      // Apply ordering
      if (options?.orderBy) {
        for (const order of options.orderBy) {
          query = query.order(order.column, { ascending: order.ascending !== false });
        }
      }

      // Apply pagination
      if (options?.limit) {
        query = query.limit(options.limit);
      }
      if (options?.offset) {
        query = query.range(options.offset, options.offset + (options.limit || 1000) - 1);
      }

      const { data, error, count } = await query;

      return {
        data: data as T[] || null,
        error: error ? this.mapError(error) : null,
        count: count || undefined
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async selectOne<T = any>(table: string, options?: QueryOptions): Promise<DatabaseResponse<T>> {
    const response = await this.select<T>(table, { ...options, limit: 1 });
    return {
      data: response.data && response.data.length > 0 ? response.data[0] : null,
      error: response.error
    };
  }

  async insert<T = any>(table: string, data: any, options?: MutationOptions): Promise<DatabaseResponse<T>> {
    try {
      let query = this.client.from(table).insert(data);

      // For insert, we need to handle select separately
      if (options?.returning) {
        const { data: result, error } = await query.select(options.returning);
        return {
          data: result as T || null,
          error: error ? this.mapError(error) : null
        };
      } else {
        const { data: result, error } = await query.select('*');
        return {
          data: result as T || null,
          error: error ? this.mapError(error) : null
        };
      }
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async update<T = any>(table: string, data: any, filters: QueryFilter[], options?: MutationOptions): Promise<DatabaseResponse<T>> {
    try {
      let query = this.client.from(table).update(data);

      // Apply filters
      for (const filter of filters) {
        query = this.applyFilter(query, filter);
      }

      // For update, we need to handle select separately
      if (options?.returning) {
        const { data: result, error } = await query.select(options.returning);
        return {
          data: result as T || null,
          error: error ? this.mapError(error) : null
        };
      } else {
        const { data: result, error } = await query.select('*');
        return {
          data: result as T || null,
          error: error ? this.mapError(error) : null
        };
      }
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async delete<T = any>(table: string, filters: QueryFilter[]): Promise<DatabaseResponse<T>> {
    try {
      let query = this.client.from(table).delete();

      // Apply filters
      for (const filter of filters) {
        query = this.applyFilter(query, filter);
      }

      const { data, error } = await query;

      return {
        data: data as T || null,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async query<T = any>(sql: string, params?: any[]): Promise<DatabaseResponse<T>> {
    try {
      const { data, error } = await this.client.rpc('execute_sql', { sql, params });

      return {
        data: data as T || null,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  // Auth methods
  async signUp(email: string, password: string, metadata?: any): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.auth.signUp({
        email,
        password,
        options: { data: metadata }
      });

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async signIn(email: string, password: string): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.auth.signInWithPassword({
        email,
        password
      });

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async signOut(token: string): Promise<DatabaseResponse<any>> {
    try {
      const { error } = await this.client.auth.signOut();

      return {
        data: { success: true },
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async getUser(userId: string): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.auth.getUser();

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async updateUser(userId: string, data: any): Promise<DatabaseResponse<any>> {
    try {
      const { data: result, error } = await this.client.auth.updateUser(data);

      return {
        data: result,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async deleteUser(userId: string): Promise<DatabaseResponse<any>> {
    try {
      // Note: Supabase doesn't have a direct delete user method in the client
      // This would typically be done via admin API or RLS policies
      const { data, error } = await this.client
        .from('users')
        .delete()
        .eq('id', userId);

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async refreshToken(refreshToken: string): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.auth.refreshSession({ refresh_token: refreshToken });

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async verifyToken(token: string): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.auth.getUser(token);

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  // Storage methods
  async uploadFile(bucket: string, path: string, file: Buffer | Blob, options?: any): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.storage.from(bucket).upload(path, file, options);

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async downloadFile(bucket: string, path: string): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.storage.from(bucket).download(path);

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async deleteFile(bucket: string, path: string): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.storage.from(bucket).remove([path]);

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  getPublicUrl(bucket: string, path: string): string {
    const { data } = this.client.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  async getSignedUrl(bucket: string, path: string, expiresIn: number = 3600): Promise<DatabaseResponse<string>> {
    try {
      const { data, error } = await this.client.storage.from(bucket).createSignedUrl(path, expiresIn);

      return {
        data: data?.signedUrl || null,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async createBucket(name: string, options?: any): Promise<DatabaseResponse<any>> {
    try {
      const { data, error } = await this.client.storage.createBucket(name, options);

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async listBuckets(): Promise<DatabaseResponse<any[]>> {
    try {
      const { data, error } = await this.client.storage.listBuckets();

      return {
        data,
        error: error ? this.mapError(error) : null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  // Helper methods
  private applyFilter(query: any, filter: QueryFilter): any {
    switch (filter.operator) {
      case 'eq':
        return query.eq(filter.column, filter.value);
      case 'neq':
        return query.neq(filter.column, filter.value);
      case 'gt':
        return query.gt(filter.column, filter.value);
      case 'gte':
        return query.gte(filter.column, filter.value);
      case 'lt':
        return query.lt(filter.column, filter.value);
      case 'lte':
        return query.lte(filter.column, filter.value);
      case 'like':
        return query.like(filter.column, filter.value);
      case 'ilike':
        return query.ilike(filter.column, filter.value);
      case 'in':
        return query.in(filter.column, filter.value);
      case 'is':
        return query.is(filter.column, filter.value);
      case 'not':
        return query.not(filter.column, filter.operator, filter.value);
      default:
        return query;
    }
  }

  private mapError(error: any): DatabaseError {
    return {
      message: error.message || 'Unknown database error',
      code: error.code,
      details: error.details,
      hint: error.hint
    };
  }
}
