/**
 * PostgreSQL Database Implementation
 * Direct PostgreSQL implementation using pg library
 */

import { Pool, PoolConfig } from 'pg';

import { log } from '../config';
// import bcrypt from 'bcrypt'; // Optional for basic auth
import { 
  IDatabase, 
  IAuthDatabase, 
  DatabaseConfig, 
  DatabaseResponse, 
  DatabaseError,
  QueryOptions,
  QueryFilter,
  MutationOptions 
} from '../interfaces/database.interface';

export class PostgreSQLDatabase implements IDatabase, IAuthDatabase {
  private pool: Pool;
  private config: DatabaseConfig;

  constructor(config: DatabaseConfig) {
    this.config = config;
    
    const poolConfig: PoolConfig = {
      connectionString: config.connectionString,
      host: config.host,
      port: config.port || 5432,
      database: config.database,
      user: config.username,
      password: config.password,
      ssl: config.ssl ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };

    this.pool = new Pool(poolConfig);
  }

  async connect(): Promise<void> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      client.release();
  log.info('PostgreSQL database connected successfully');
    } catch (error) {
      log.error('PostgreSQL connection error', { error });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    await this.pool.end();
    log.info('PostgreSQL connection pool closed');
  }

  async isHealthy(): Promise<boolean> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      client.release();
      return true;
    } catch {
      return false;
    }
  }

  // Basic CRUD operations
  async select<T = any>(table: string, options?: QueryOptions): Promise<DatabaseResponse<T[]>> {
    try {
      const { query, params } = this.buildSelectQuery(table, options);
      const result = await this.pool.query(query, params);

      return {
        data: result.rows as T[],
        error: null,
        count: result.rowCount || undefined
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
      const { query, params } = this.buildInsertQuery(table, data, options);
      const result = await this.pool.query(query, params);

      return {
        data: result.rows[0] as T || null,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async update<T = any>(table: string, data: any, filters: QueryFilter[], options?: MutationOptions): Promise<DatabaseResponse<T>> {
    try {
      const { query, params } = this.buildUpdateQuery(table, data, filters, options);
      const result = await this.pool.query(query, params);

      return {
        data: result.rows[0] as T || null,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async delete<T = any>(table: string, filters: QueryFilter[]): Promise<DatabaseResponse<T>> {
    try {
      const { query, params } = this.buildDeleteQuery(table, filters);
      const result = await this.pool.query(query, params);

      return {
        data: result.rows as T || null,
        error: null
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
      const result = await this.pool.query(sql, params);

      return {
        data: result.rows as T || null,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  // Auth methods (basic implementation)
  async signUp(email: string, password: string, metadata?: any): Promise<DatabaseResponse<any>> {
    try {
      // For now, store password as plain text (NOT RECOMMENDED FOR PRODUCTION)
      // TODO: Implement proper password hashing
      const query = `
        INSERT INTO users (email, password, metadata, created_at)
        VALUES ($1, $2, $3, NOW())
        RETURNING id, email, metadata, created_at
      `;
      const result = await this.pool.query(query, [email, password, metadata || {}]);

      return {
        data: { user: result.rows[0] },
        error: null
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
      const query = 'SELECT id, email, password, metadata FROM users WHERE email = $1';
      const result = await this.pool.query(query, [email]);

      if (result.rows.length === 0) {
        return {
          data: null,
          error: { message: 'Invalid credentials' }
        };
      }

      const user = result.rows[0];
      // For now, simple string comparison (NOT RECOMMENDED FOR PRODUCTION)
      // TODO: Implement proper password verification
      const isValid = password === user.password;

      if (!isValid) {
        return {
          data: null,
          error: { message: 'Invalid credentials' }
        };
      }

      // Remove password from response
  const { password: _pw, ...userWithoutPassword } = user;
  void _pw; // explicitly mark unused

      return {
        data: { user: userWithoutPassword },
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async signOut(_token: string): Promise<DatabaseResponse<any>> {
    // For stateless JWT, we don't need to do anything
    // In a real implementation, you might want to blacklist the token
    void _token; // intentionally unused
    return {
      data: { success: true },
      error: null
    };
  }

  async getUser(userId: string): Promise<DatabaseResponse<any>> {
    try {
      const query = 'SELECT id, email, metadata, created_at FROM users WHERE id = $1';
      const result = await this.pool.query(query, [userId]);

      return {
        data: result.rows[0] || null,
        error: null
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
      const setClause = Object.keys(data).map((key, index) => `${key} = $${index + 2}`).join(', ');
      const query = `
        UPDATE users 
        SET ${setClause}, updated_at = NOW()
        WHERE id = $1
        RETURNING id, email, metadata, created_at, updated_at
      `;
  const params = [userId, ...Object.values(data)];
      const result = await this.pool.query(query, params);

      return {
        data: result.rows[0] || null,
        error: null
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
      const query = 'DELETE FROM users WHERE id = $1 RETURNING id';
      const result = await this.pool.query(query, [userId]);

      return {
        data: result.rows[0] || null,
        error: null
      };
    } catch (error) {
      return {
        data: null,
        error: this.mapError(error)
      };
    }
  }

  async refreshToken(_refreshToken: string): Promise<DatabaseResponse<any>> {
    // This would typically involve validating the refresh token
    // and generating new access tokens
    void _refreshToken; // intentionally unused
    return {
      data: { message: 'Refresh token not implemented for PostgreSQL' },
      error: { message: 'Not implemented' }
    };
  }

  async verifyToken(_token: string): Promise<DatabaseResponse<any>> {
    // This would typically involve validating the JWT token
    void _token; // intentionally unused
    return {
      data: { message: 'Token verification not implemented for PostgreSQL' },
      error: { message: 'Not implemented' }
    };
  }

  // Query builders
  private buildSelectQuery(table: string, options?: QueryOptions): { query: string; params: any[] } {
    let query = `SELECT ${options?.select || '*'} FROM ${table}`;
  const params: any[] = [];
    let paramIndex = 1;

    // WHERE clause
    if (options?.filters && options.filters.length > 0) {
      const whereClause = options.filters.map(filter => {
        params.push(filter.value);
        return `${filter.column} ${this.mapOperator(filter.operator)} $${paramIndex++}`;
      }).join(' AND ');
      query += ` WHERE ${whereClause}`;
    }

    // ORDER BY clause
    if (options?.orderBy && options.orderBy.length > 0) {
      const orderClause = options.orderBy.map(order => 
        `${order.column} ${order.ascending !== false ? 'ASC' : 'DESC'}`
      ).join(', ');
      query += ` ORDER BY ${orderClause}`;
    }

    // LIMIT and OFFSET
    if (options?.limit) {
      query += ` LIMIT $${paramIndex++}`;
      params.push(options.limit);
    }
    if (options?.offset) {
      query += ` OFFSET $${paramIndex++}`;
      params.push(options.offset);
    }

    return { query, params };
  }

  private buildInsertQuery(table: string, data: any, options?: MutationOptions): { query: string; params: any[] } {
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');

    let query = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    
    if (options?.returning) {
      query += ` RETURNING ${options.returning}`;
    } else {
      query += ' RETURNING *';
    }

    return { query, params: values };
  }

  private buildUpdateQuery(table: string, data: any, filters: QueryFilter[], options?: MutationOptions): { query: string; params: any[] } {
    const setClause = Object.keys(data).map((key, index) => `${key} = $${index + 1}`).join(', ');
    let query = `UPDATE ${table} SET ${setClause}`;
  const params = Object.values(data);
  let paramIndex = params.length + 1;

    // WHERE clause
    if (filters.length > 0) {
      const whereClause = filters.map(filter => {
        params.push(filter.value);
        return `${filter.column} ${this.mapOperator(filter.operator)} $${paramIndex++}`;
      }).join(' AND ');
      query += ` WHERE ${whereClause}`;
    }

    if (options?.returning) {
      query += ` RETURNING ${options.returning}`;
    } else {
      query += ' RETURNING *';
    }

    return { query, params };
  }

  private buildDeleteQuery(table: string, filters: QueryFilter[]): { query: string; params: any[] } {
    let query = `DELETE FROM ${table}`;
  const params: any[] = [];
    let paramIndex = 1;

    // WHERE clause
    if (filters.length > 0) {
      const whereClause = filters.map(filter => {
        params.push(filter.value);
        return `${filter.column} ${this.mapOperator(filter.operator)} $${paramIndex++}`;
      }).join(' AND ');
      query += ` WHERE ${whereClause}`;
    }

    query += ' RETURNING *';

    return { query, params };
  }

  private mapOperator(operator: string): string {
    switch (operator) {
      case 'eq': return '=';
      case 'neq': return '!=';
      case 'gt': return '>';
      case 'gte': return '>=';
      case 'lt': return '<';
      case 'lte': return '<=';
      case 'like': return 'LIKE';
      case 'ilike': return 'ILIKE';
      case 'in': return 'IN';
      case 'is': return 'IS';
      case 'not': return 'NOT';
      default: return '=';
    }
  }

  private mapError(error: any): DatabaseError {
    return {
      message: error.message || 'Unknown database error',
      code: error.code,
      details: error.detail,
      hint: error.hint
    };
  }
}
