/**
 * Generic Repository Pattern
 * Provides common database operations with type safety
 */

import { IDatabase, DatabaseResponse, QueryFilter } from '../interfaces/database.interface';

export interface IRepository<T> {
  // Basic CRUD operations
  findAll(filters?: QueryFilter[], options?: { limit?: number; offset?: number; orderBy?: string }): Promise<T[]>;
  findOne(id: string | number): Promise<T | null>;
  findBy(filters: QueryFilter[]): Promise<T[]>;
  create(data: Partial<T>): Promise<T>;
  update(id: string | number, data: Partial<T>): Promise<T | null>;
  delete(id: string | number): Promise<boolean>;
  
  // Advanced operations
  count(filters?: QueryFilter[]): Promise<number>;
  exists(id: string | number): Promise<boolean>;
  bulkCreate(data: Partial<T>[]): Promise<T[]>;
  bulkUpdate(updates: { id: string | number; data: Partial<T> }[]): Promise<T[]>;
  bulkDelete(ids: (string | number)[]): Promise<boolean>;
}

export class GenericRepository<T> implements IRepository<T> {
  constructor(
    private db: IDatabase,
    private tableName: string,
    private primaryKey: string = 'id'
  ) {}

  async findAll(filters?: QueryFilter[], options?: { limit?: number; offset?: number; orderBy?: string }): Promise<T[]> {
    const queryOptions = {
      filters,
      limit: options?.limit,
      offset: options?.offset,
      orderBy: options?.orderBy ? [{ column: options.orderBy, ascending: true }] : undefined
    };

    const result = await this.db.select<T>(this.tableName, queryOptions);
    
    if (result.error) {
      throw new Error(`Failed to find records: ${result.error.message}`);
    }
    
    return result.data || [];
  }

  async findOne(id: string | number): Promise<T | null> {
    const filters: QueryFilter[] = [{ column: this.primaryKey, operator: 'eq', value: id }];
    const result = await this.db.selectOne<T>(this.tableName, { filters });
    
    if (result.error) {
      throw new Error(`Failed to find record: ${result.error.message}`);
    }
    
    return result.data;
  }

  async findBy(filters: QueryFilter[]): Promise<T[]> {
    const result = await this.db.select<T>(this.tableName, { filters });
    
    if (result.error) {
      throw new Error(`Failed to find records: ${result.error.message}`);
    }
    
    return result.data || [];
  }

  async create(data: Partial<T>): Promise<T> {
    const result = await this.db.insert<T>(this.tableName, data);
    
    if (result.error) {
      throw new Error(`Failed to create record: ${result.error.message}`);
    }
    
    if (!result.data) {
      throw new Error('Create operation returned no data');
    }
    
    return Array.isArray(result.data) ? result.data[0] : result.data;
  }

  async update(id: string | number, data: Partial<T>): Promise<T | null> {
    const filters: QueryFilter[] = [{ column: this.primaryKey, operator: 'eq', value: id }];
    const result = await this.db.update<T>(this.tableName, data, filters);
    
    if (result.error) {
      throw new Error(`Failed to update record: ${result.error.message}`);
    }
    
    return Array.isArray(result.data) ? result.data[0] : result.data;
  }

  async delete(id: string | number): Promise<boolean> {
    const filters: QueryFilter[] = [{ column: this.primaryKey, operator: 'eq', value: id }];
    const result = await this.db.delete(this.tableName, filters);
    
    if (result.error) {
      throw new Error(`Failed to delete record: ${result.error.message}`);
    }
    
    return result.data !== null;
  }

  async count(filters?: QueryFilter[]): Promise<number> {
    const result = await this.db.select(this.tableName, { 
      select: 'COUNT(*) as count',
      filters 
    });
    
    if (result.error) {
      throw new Error(`Failed to count records: ${result.error.message}`);
    }
    
    const countData = result.data?.[0] as any;
    return parseInt(countData?.count || '0', 10);
  }

  async exists(id: string | number): Promise<boolean> {
    const filters: QueryFilter[] = [{ column: this.primaryKey, operator: 'eq', value: id }];
    const result = await this.db.select(this.tableName, { 
      select: this.primaryKey,
      filters,
      limit: 1 
    });
    
    if (result.error) {
      throw new Error(`Failed to check existence: ${result.error.message}`);
    }
    
    return (result.data?.length || 0) > 0;
  }

  async bulkCreate(data: Partial<T>[]): Promise<T[]> {
    const promises = data.map(item => this.create(item));
    return await Promise.all(promises);
  }

  async bulkUpdate(updates: { id: string | number; data: Partial<T> }[]): Promise<T[]> {
    const promises = updates.map(update => this.update(update.id, update.data));
    const results = await Promise.all(promises);
    return results.filter(item => item !== null) as T[];
  }

  async bulkDelete(ids: (string | number)[]): Promise<boolean> {
    const promises = ids.map(id => this.delete(id));
    const results = await Promise.all(promises);
    return results.every(result => result === true);
  }

  // Custom query methods
  async findByField(field: string, value: any): Promise<T[]> {
    const filters: QueryFilter[] = [{ column: field, operator: 'eq', value }];
    return this.findBy(filters);
  }

  async findOneByField(field: string, value: any): Promise<T | null> {
    const filters: QueryFilter[] = [{ column: field, operator: 'eq', value }];
    const results = await this.findBy(filters);
    return results.length > 0 ? results[0] : null;
  }

  async paginate(page: number = 1, limit: number = 10, filters?: QueryFilter[]): Promise<{
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const offset = (page - 1) * limit;
    
    // Get total count
    const total = await this.count(filters);
    
    // Get paginated data
    const data = await this.findAll(filters, { limit, offset });
    
    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  // Raw query support
  async executeQuery<R = any>(sql: string, params?: any[]): Promise<R> {
    const result = await this.db.query<R>(sql, params);
    
    if (result.error) {
      throw new Error(`Query execution failed: ${result.error.message}`);
    }
    
    return result.data as R;
  }
}
