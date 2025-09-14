import { supabase, log } from '../config';
import { CreateProductDto, UpdateProductDto } from '../dto/product.dto';
import { createError } from '../middleware';
import { ErrorCode } from '../types/error-codes';
import { generateSlug } from '../utils';
import { ProductBase } from '../types/domain';
import { DbProductRow, PaginatedResult } from '../types/db-domain';

export interface ProductFilter {
  category?: string | string[];
  search?: string;
  page: number;
  limit: number;
}

export class ProductRepository {
  async findMany(filter: ProductFilter): Promise<PaginatedResult<DbProductRow>> {
    let query = supabase
      .from('products')
      .select(`id,name,description,slug,price,stock_quantity,sku,power,is_active,category_id,image_folder,categories(name)`, { count: 'exact' })
      .eq('is_active', true);

    if (filter.category) {
      if (Array.isArray(filter.category)) query = query.in('category_id', filter.category);
      else query = query.eq('category_id', filter.category);
    }

    if (filter.search) {
      const pattern = `%${filter.search}%`;
      query = query.or(`name.ilike.${pattern},description.ilike.${pattern}`);
    }

    const offset = (filter.page - 1) * filter.limit;
    query = query.range(offset, offset + filter.limit - 1).order('id', { ascending: true });

    const { data, error, count } = await query;
    if (error) {
      log.error('Error listing products', { error });
      throw createError.internal('Error listing products');
    }
    return {
      data: (data || []) as unknown as DbProductRow[],
      total: count || 0,
      page: filter.page,
      limit: filter.limit
    };
  }

  async findById(id: string | number): Promise<{ data: ProductBase | null; error: { code?: string; message?: string } | null }> {
    return await supabase
      .from('products')
      .select(`*, categories(name)`) // join category name
      .eq('id', id)
      .single<ProductBase>();
  }

  private async generateUniqueSlug(baseSlug: string, excludeId?: string | number): Promise<string> {
    let uniqueSlug = baseSlug;
    let counter = 1;
    // PGRST116 => no rows found
    // eslint-disable-next-line no-constant-condition
    while (true) {
      let query = supabase.from('products').select('id').eq('slug', uniqueSlug).limit(1).single();
      if (excludeId) {
        query = supabase.from('products').select('id').eq('slug', uniqueSlug).neq('id', excludeId).limit(1).single();
      }
      const { data, error } = await query;
      if (error && (error as { code?: string }).code !== 'PGRST116') {
        log.error('Error checking slug uniqueness', { error, slug: uniqueSlug });
        throw createError.internal('Error checking slug uniqueness');
      }
      if (!data) break;
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }
    return uniqueSlug;
  }

  async createProduct(dto: CreateProductDto): Promise<ProductBase> {
  const { name, description, price, stock_quantity, sku, category_id, is_active = true, power } = dto as CreateProductDto & { power?: string | number | null };
    // Generate base slug
  const baseSlug = generateSlug(name || '');

    // SKU uniqueness if provided
    if (sku) {
      const { data: skuExists, error: skuError } = await supabase
        .from('products')
        .select('id')
        .eq('sku', sku)
        .single();
      if (skuError && (skuError as { code?: string }).code !== 'PGRST116') {
        log.error('Error checking SKU', { error: skuError, sku });
        throw createError.internal('Error checking SKU uniqueness');
      }
      if (skuExists) {
        throw createError.conflict('Product with this SKU already exists', ErrorCode.SKU_EXISTS);
      }
    }

    const uniqueSlug = await this.generateUniqueSlug(baseSlug);

    const insert = {
      name,
      slug: uniqueSlug,
      description,
      price,
      stock_quantity,
      sku,
      category_id,
      is_active,
      power
    };
  const { data: product, error } = await supabase.from('products').insert(insert).select().single<ProductBase>();
    if (error) {
      log.error('Error creating product', { error });
      throw createError.internal('Error creating product');
    }
    return product;
  }

  async updateProduct(id: string | number, dto: UpdateProductDto): Promise<ProductBase> {
  const { data: existing, error: existingError } = await supabase.from('products').select('*').eq('id', id).single<ProductBase>();
    if (existingError || !existing) {
      throw createError.notFound('Product not found', ErrorCode.PRODUCT_NOT_FOUND);
    }
  const updateObj: Partial<DbProductRow> & { updated_at: string } = { ...(dto as Partial<DbProductRow>), updated_at: new Date().toISOString() };
    // Handle slug if name changes
    if (dto.name && dto.name !== existing.name) {
  const baseSlug = generateSlug(dto.name || '');
      updateObj.slug = await this.generateUniqueSlug(baseSlug, id);
    }
    // Handle SKU uniqueness
    if (dto.sku && dto.sku !== existing.sku) {
      const { data: skuExists, error: skuError } = await supabase
        .from('products')
        .select('id')
        .eq('sku', dto.sku)
        .neq('id', id)
        .single();
      if (skuError && (skuError as { code?: string }).code !== 'PGRST116') {
        log.error('Error checking SKU', { error: skuError });
        throw createError.internal('Error checking SKU uniqueness');
      }
  if (skuExists) throw createError.conflict('Product with this SKU already exists', ErrorCode.SKU_EXISTS);
    }
  const { data: updated, error: updateError } = await supabase.from('products').update(updateObj).eq('id', id).select().single<ProductBase>();
    if (updateError) {
      log.error('Error updating product', { error: updateError, id });
      throw createError.internal('Error updating product');
    }
    return updated;
  }

  async softDeleteProduct(id: string | number): Promise<Pick<ProductBase,'id'|'name'>> {
    const { data: existing, error: existingError } = await supabase.from('products').select('id,name').eq('id', id).single<{ id: ProductBase['id']; name: string }>();
    if (existingError || !existing) {
      throw createError.notFound('Product not found', ErrorCode.PRODUCT_NOT_FOUND);
    }
    const { data: deleted, error: deleteError } = await supabase
      .from('products')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id,name')
      .single<{ id: ProductBase['id']; name: string }>();
    if (deleteError) {
      log.error('Error deleting product', { error: deleteError, id });
      throw createError.internal('Error deleting product');
    }
    return deleted as Pick<ProductBase,'id'|'name'>;
  }
}

export const productRepository = new ProductRepository();
