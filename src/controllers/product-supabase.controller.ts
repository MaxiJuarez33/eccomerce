import { Request, Response } from 'express';
import { supabase } from '../config/supabase'; // legacy direct for some ops (to be removed fully)
import { productRepository } from '../repositories/product.repository';
import { createError } from '../middleware/error.middleware';
import { GetProductsQueryDto, CreateProductDto, UpdateProductDto } from '../dto/product.dto';
import { ApiResponse } from '../types';
import { CacheService, CACHE_TIMES } from '../services/cache.service';
import { log } from '../config/logger';

// Helper function to remove null values from an object
const removeNullValues = (obj: any): any => {
  const cleaned: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== null && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  const { category, search, page = 1, limit = 20 }: GetProductsQueryDto = req.query as any;
  // Clamp & sanitize inputs
  const safeLimit = Math.min(Math.max(parseInt(limit as any) || 20, 1), 100);
  const safePage = Math.max(parseInt(page as any) || 1, 1);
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
    const { data: products, error, count } = await productRepository.findMany({
      category: category as any,
      search: safeSearch,
      page: pageNum,
      limit: limitNum
    });

    if (error) {
  log.error('Supabase query error fetching products', { error, module: 'product' });
      throw createError.internal('Error fetching products');
    }    // Process products to include only requested fields and format data
    const processedProducts = products?.map((product: any) => {
      // Construct primary image URL from image_folder (relative path)
      const imageUrl = product.image_folder 
        ? `/images/${product.image_folder}/${product.image_folder}_01.jpeg`
        : null;
      
      // Create short description (first 100 characters of description)
      const shortDescription = product.description
        ? product.description.length > 100 
          ? product.description.substring(0, 100) + '...'
          : product.description
        : null;      const productData = {
        id: product.id,
        name: product.name,
        description: product.description,
        short_description: shortDescription,
        slug: product.slug,
        price: product.price,
        stock_quantity: product.stock_quantity,
        image_url: imageUrl,
        image_folder: product.image_folder ? `images/${product.image_folder}` : null,
        category_id: product.category_id,
        category_name: product.categories?.name || null,
        power: product.power,
        sku: product.sku,
        is_active: product.is_active
      };

      // Remove null values from the response
      return removeNullValues(productData);
    }) || [];// Get total count for pagination
    const response: ApiResponse<any> = {
      success: true,
      data: processedProducts,
      meta: {
  total: count || 0,
        page: pageNum,
        limit: limitNum,
  pages: Math.ceil((count || 0) / limitNum)
      }
    };    // Almacenar en cache antes de enviar la respuesta
    CacheService.set(cacheKey, response, CACHE_TIMES.PRODUCTS);

    res.locals.cacheHit = false;
    res.json(response);
  } catch (error) {
  log.error('Error in getProducts handler', { error, module: 'product' });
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
    const processedProduct = {
      ...product,
      category_name: product.categories?.name || null,
      image_url: imageUrl,
      image_folder: product.image_folder ? `images/${product.image_folder}` : null,
      categories: undefined // Remove to clean response
    };

    // Remove null values from the response
    const cleanedProduct = removeNullValues(processedProduct);

    const response: ApiResponse<any> = {
      success: true,
      data: cleanedProduct
    };

    res.json(response);
  } catch (error) {
  log.error('Error in getProductById', { error, id, module: 'product' });
    throw error;
  }
};

// Helper function to generate slug from product name
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Admin functions - now implemented for Supabase
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const dto: CreateProductDto = req.body;
    const product = await productRepository.createProduct(dto);
    CacheService.clearPattern('products');
    log.success('Product created', { productId: product.id, module: 'product' });
    const response: ApiResponse<any> = { success: true, message: 'Product created successfully', data: product };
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
    const response: ApiResponse<any> = { success: true, message: 'Product updated successfully', data: updated };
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
    const response: ApiResponse<any> = { success: true, message: 'Product deleted successfully', data: deleted };
    res.status(200).json(response);
  } catch (error) {
    log.error('Error in deleteProduct', { error, id, module: 'product' });
    throw error;
  }
};
