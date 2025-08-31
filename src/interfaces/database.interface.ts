/**
 * Database Interface - Abstraction layer for database operations
 * Supports multiple PostgreSQL providers (Supabase, pg, Prisma, etc.)
 */

// Base query response structure
export interface DatabaseResponse<T = any> {
  data: T | null;
  error: DatabaseError | null;
  count?: number;
}

// Database error structure
export interface DatabaseError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}

// Generic query filters
export interface QueryFilter {
  column: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'is' | 'not';
  value: any;
}

// Query options
export interface QueryOptions {
  select?: string;
  filters?: QueryFilter[];
  orderBy?: { column: string; ascending?: boolean }[];
  limit?: number;
  offset?: number;
  single?: boolean;
}

// Insert/Update options
export interface MutationOptions {
  returning?: string;
  onConflict?: string;
}

// Base database interface
export interface IDatabase {
  // Basic CRUD operations
  select<T = any>(table: string, options?: QueryOptions): Promise<DatabaseResponse<T[]>>;
  selectOne<T = any>(table: string, options?: QueryOptions): Promise<DatabaseResponse<T>>;
  insert<T = any>(table: string, data: any, options?: MutationOptions): Promise<DatabaseResponse<T>>;
  update<T = any>(table: string, data: any, filters: QueryFilter[], options?: MutationOptions): Promise<DatabaseResponse<T>>;
  delete<T = any>(table: string, filters: QueryFilter[]): Promise<DatabaseResponse<T>>;
  
  // Raw query support
  query<T = any>(sql: string, params?: any[]): Promise<DatabaseResponse<T>>;
  
  // Connection management
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  
  // Health check
  isHealthy(): Promise<boolean>;
}

// Authentication specific interface
export interface IAuthDatabase extends IDatabase {
  // User authentication
  signUp(email: string, password: string, metadata?: any): Promise<DatabaseResponse<any>>;
  signIn(email: string, password: string): Promise<DatabaseResponse<any>>;
  signOut(token: string): Promise<DatabaseResponse<any>>;
  
  // User management
  getUser(userId: string): Promise<DatabaseResponse<any>>;
  updateUser(userId: string, data: any): Promise<DatabaseResponse<any>>;
  deleteUser(userId: string): Promise<DatabaseResponse<any>>;
  
  // Session management
  refreshToken(refreshToken: string): Promise<DatabaseResponse<any>>;
  verifyToken(token: string): Promise<DatabaseResponse<any>>;
}

// File storage interface (for Supabase Storage compatibility)
export interface IStorageDatabase {
  // Connection management (shared with base interface)
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  
  // File operations
  uploadFile(bucket: string, path: string, file: Buffer | Blob, options?: any): Promise<DatabaseResponse<any>>;
  downloadFile(bucket: string, path: string): Promise<DatabaseResponse<any>>;
  deleteFile(bucket: string, path: string): Promise<DatabaseResponse<any>>;
  
  // URL generation
  getPublicUrl(bucket: string, path: string): string;
  getSignedUrl(bucket: string, path: string, expiresIn?: number): Promise<DatabaseResponse<string>>;
  
  // Bucket management
  createBucket(name: string, options?: any): Promise<DatabaseResponse<any>>;
  listBuckets(): Promise<DatabaseResponse<any[]>>;
}

// Database provider types
export type DatabaseProvider = 'supabase' | 'postgresql' | 'prisma';

// Database configuration
export interface DatabaseConfig {
  provider: DatabaseProvider;
  connectionString?: string;
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
  ssl?: boolean;
  // Supabase specific
  supabaseUrl?: string;
  supabaseKey?: string;
  // Additional provider-specific options
  options?: Record<string, any>;
}
