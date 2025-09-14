import { Request, Response } from 'express';

import { log } from '../config'; // supabase import unused
import { GetProductsQueryDto, CreateProductDto, UpdateProductDto } from '../dto/product.dto';
import { createError } from '../middleware';
import { productRepository, categoryRepository } from '../repositories';
import { DbProductRow } from '../types/db-domain';
import { CacheService } from '../services';
import { ApiResponse } from '../types';
import { ProductBase, buildPaginatedResponse } from '../types/domain';

// Local cache TTL (seconds) replacing removed CACHE_TIMES.PRODUCTS
const PRODUCTS_CACHE_TTL = 60; // adjust if needed

interface ProductListItem extends Pick<ProductBase,'id'|'name'|'description'|'slug'|'price'|'stock_quantity'|'image_folder'|'category_id'|'power'|'sku'|'is_active'> {
  short_description?: string;
  image_url?: string | null;
  category_name?: string | null;
}

const removeNullValues = <T extends object>(obj: T): T => {
  const cleaned: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== null && v !== undefined) cleaned[k] = v;
  });
  return cleaned as T;
};

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as Partial<GetProductsQueryDto>;
  const category = query.category;
  const search = query.search;
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  // Clamp & sanitize inputs
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  let safeSearch: string | undefined = undefined;
  if (search && typeof search === 'string') {
    const trimmed = search.trim().slice(0, 50);
    // Escape % and _ used by ilike patterns
    safeSearch = trimmed.replace(/[%_]/g, ch => `\\${ch}`);
  }
  
  try {
    // Generar clave única para el cache basada en parámetros
    const cacheKey = CacheService.generateKey(
      'products',
      category || 'all',
      search || 'none',
      page.toString(),
      limit.toString()
    );    // Intentar obtener del cache primero
    const cachedProducts = CacheService.get(cacheKey);
    if (cachedProducts) {
      res.locals.cacheHit = true;
      res.json(cachedProducts);
      return;
    }
    const pageNum = safePage;
    const limitNum = safeLimit;
    const { data: products, total } = await productRepository.findMany({
      category: (Array.isArray(category) ? category : category ? [category] : undefined) as string[] | undefined,
      search: safeSearch,
      page: pageNum,
      limit: limitNum
    });
    // Process products to include only requested fields and format data
  const processedProducts: ProductListItem[] = (products as DbProductRow[]).map((product): ProductListItem => {
      // Construct primary image URL from image_folder (relative path)
      const imageUrl = product.image_folder 
        ? `/images/${product.image_folder}/${product.image_folder}_01.jpeg`
        : null;
      
      // Create short description (first 100 characters of description)
      const shortDescription = product.description
        ? product.description.length > 100 
          ? product.description.substring(0, 100) + '...'
          : product.description
        : null;

      const productData: ProductListItem = {
        id: product.id,
        name: product.name,
        description: product.description,
        short_description: shortDescription || undefined,
        slug: product.slug,
        price: parseFloat(product.price),
        stock_quantity: product.stock_quantity,
        image_url: imageUrl,
        image_folder: product.image_folder ? `images/${product.image_folder}` : null,
        category_id: product.category_id,
        category_name: product.categories?.name || null,
        power: typeof product.power === 'number' ? String(product.power) : (product.power ?? undefined),
        sku: product.sku,
        is_active: product.is_active
      };

      // Remove null values from the response
      return removeNullValues(productData);
    }) || [];// Get total count for pagination
    const response = buildPaginatedResponse<ProductListItem>({
      data: processedProducts,
      total: total,
      page: pageNum,
      limit: limitNum
    });    // Almacenar en cache antes de enviar la respuesta
  CacheService.set(cacheKey, response, PRODUCTS_CACHE_TTL);

    res.locals.cacheHit = false;
    res.json(response);
  } catch (caught: unknown) {
    const meta = caught instanceof Error ? { message: caught.message } : { message: 'Unknown error' };
  log.error('Error in getProducts handler', { error: meta, module: 'product' });
    throw createError.internal('Error fetching products');
  }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
  const { data: product, error } = await productRepository.findById(id);

    if (error || !product) {
      throw createError.notFound('Product not found');
    }    // Construct primary image URL from image_folder (relative path)
    const imageUrl = product.image_folder 
      ? `/images/${product.image_folder}/${product.image_folder}_01.jpeg`
      : null;

    // Process the product to include category name and image URL
    const processedProduct: ProductListItem = removeNullValues({
      id: product.id,
      name: product.name,
      description: product.description,
      slug: product.slug,
      price: product.price,
      stock_quantity: product.stock_quantity,
      image_folder: product.image_folder ? `images/${product.image_folder}` : null,
      category_id: product.category_id,
      power: product.power,
      sku: product.sku,
      is_active: product.is_active,
      category_name: product.categories?.name || null,
      image_url: imageUrl
    });

    // Remove null values from the response
    const response: ApiResponse<ProductListItem> = {
      success: true,
      data: processedProduct
    };

    res.json(response);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error('Unknown error');
  log.error('Error in getProductById', { error: err.message, id, module: 'product' });
    throw err;
  }
};


// Admin functions - now implemented for Supabase
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const dto: CreateProductDto = req.body;
    const product = await productRepository.createProduct(dto);
    CacheService.clearPattern('products');
    log.success('Product created', { productId: product.id, module: 'product' });
  const response: ApiResponse<ProductBase> = { success: true, message: 'Product created successfully', data: product };
    res.status(201).json(response);
  } catch (error) {
    log.error('Error in createProduct', { error, module: 'product' });
    throw error;
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const dto: UpdateProductDto = req.body;
    const updated = await productRepository.updateProduct(id, dto);
    CacheService.clearPattern('products');
    log.success('Product updated', { productId: updated.id, module: 'product' });
  const response: ApiResponse<ProductBase> = { success: true, message: 'Product updated successfully', data: updated };
    res.status(200).json(response);
  } catch (error) {
    log.error('Error in updateProduct', { error, id, module: 'product' });
    throw error;
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const deleted = await productRepository.softDeleteProduct(id);
    CacheService.clearPattern('products');
    log.success('Product soft-deleted', { productId: deleted.id, module: 'product' });
  const response: ApiResponse<Pick<ProductBase,'id'|'name'>> = { success: true, message: 'Product deleted successfully', data: deleted };
    res.status(200).json(response);
  } catch (error) {
    log.error('Error in deleteProduct', { error, id, module: 'product' });
    throw error;
  }
};

// Retrieve list of distinct category names (basic lightweight endpoint)
export const getCategories = async (_req: Request, res: Response): Promise<void> => {
  try {
    const cacheKey = 'product_categories_all';
    const cached = CacheService.get<string[]>(cacheKey);
    if (cached) {
      res.locals.cacheHit = true;
      res.json({ success: true, data: cached });
      return;
    }
    const { data, error } = await categoryRepository.findMany({ page: 1, limit: 500 });
    if (error) throw error;
    const names = Array.isArray(data) ? [...new Set(data.map((c: any) => c.name).filter(Boolean))] : [];
    CacheService.set(cacheKey, names, 600);
    res.locals.cacheHit = false;
    res.json({ success: true, data: names });
  } catch (err) {
    log.error('Error in getCategories', { error: err, module: 'product' });
    throw createError.internal('Error fetching categories');
  }
};
