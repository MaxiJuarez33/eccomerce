/**
 * Product Controller - Database Agnostic Version
 * Uses the new repository pattern with dependency injection
 */

import { Request, Response } from 'express';
import { createError } from '../middleware/error.middleware';
import { GetProductsQueryDto, CreateProductDto, UpdateProductDto } from '../dto/product.dto';
import { ApiResponse } from '../types';
import { CacheService, CACHE_TIMES } from '../services/cache.service';
import { getProductRepository, getCategoryRepository } from '../services/repository.service';
import { Product } from '../repositories/entities.repository';
import { QueryFilter } from '../interfaces/database.interface';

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
  console.log('🛍️ Getting products with Repository Pattern');
  console.log('Query:', req.query);
  const { category, search, page = 1, limit = 20 }: GetProductsQueryDto = req.query as any;
  
  try {
    // Generate unique cache key based on parameters
    const cacheKey = CacheService.generateKey(
      'products',
      category || 'all',
      search || 'none',
      page.toString(),
      limit.toString()
    );
    
    // Try to get from cache first
    const cachedProducts = CacheService.get(cacheKey);
    if (cachedProducts) {
      console.log('📦 Returning cached products');
      res.locals.cacheHit = true;
      res.json(cachedProducts);
      return;
    }

    // If not in cache, query database using repository
    console.log('🔍 Fetching products from database via repository');
    
    const productRepo = getProductRepository();
    
    // Build filters
    const filters: QueryFilter[] = [];
    
    // Always filter for active products
    filters.push({ column: 'is_active', operator: 'eq', value: true });
    
    // Add category filter if provided
    if (category) {
      filters.push({ column: 'category_id', operator: 'eq', value: category });
    }
    
    // Add search filter if provided
    if (search) {
      filters.push({ column: 'name', operator: 'ilike', value: `%${search}%` });
    }

    // Convert page and limit to numbers
    const pageNum = parseInt(page.toString());
    const limitNum = parseInt(limit.toString());

    // Get paginated products
    const result = await productRepo.paginate(pageNum, limitNum, filters);

    // Build response data
    const productsWithUrls = result.data.map((product: Product) => ({
      ...removeNullValues(product),
      // Add image URL construction logic if needed
      image_url: product.image_url || null
    }));

    const response: ApiResponse<any> = {
      success: true,
      data: productsWithUrls,
      message: 'Products retrieved successfully',
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        pages: result.totalPages
      }
    };

    // Cache the response
    CacheService.set(cacheKey, response, CACHE_TIMES.PRODUCTS);
    res.locals.cacheHit = false;

    res.json(response);
    
  } catch (error) {
    console.error('❌ Error getting products:', error);
    throw createError.internal('Failed to retrieve products');
  }
};

export const getProduct = async (req: Request, res: Response): Promise<void> => {
  console.log('🛍️ Getting single product by ID');
  const { id } = req.params;

  try {
    // Try cache first
    const cacheKey = CacheService.generateKey('product', id);
    const cachedProduct = CacheService.get(cacheKey);
    
    if (cachedProduct) {
      console.log('📦 Returning cached product');
      res.locals.cacheHit = true;
      res.json(cachedProduct);
      return;
    }

    const productRepo = getProductRepository();
    
    // Get product by ID
    const product = await productRepo.findOne(id);

    if (!product) {
      throw createError.notFound('Product not found');
    }

    // Check if product is active
    if (!product.is_active) {
      throw createError.notFound('Product not available');
    }

    const response: ApiResponse<Product> = {
      success: true,
      data: removeNullValues(product),
      message: 'Product retrieved successfully'
    };

    // Cache the response
    CacheService.set(cacheKey, response, CACHE_TIMES.PRODUCTS);
    res.locals.cacheHit = false;

    res.json(response);

  } catch (error) {
    console.error('❌ Error getting product:', error);
    if (error instanceof Error && error.message.includes('not found')) {
      throw error;
    }
    throw createError.internal('Failed to retrieve product');
  }
};

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  console.log('➕ Creating new product');
  const productData: CreateProductDto = req.body;

  try {
    // Validate category exists if provided
    if (productData.category_id) {
      const categoryRepo = getCategoryRepository();
      const category = await categoryRepo.findOne(productData.category_id.toString());
      
      if (!category) {
        throw createError.badRequest('Invalid category ID');
      }
    }

    const productRepo = getProductRepository();
    
    // Create the product - convert types to match our Product interface
    const newProduct = await productRepo.create({
      name: productData.name,
      description: productData.description,
      price: productData.price,
      category_id: productData.category_id?.toString(),
      stock: productData.stock_quantity,
      is_active: true,
      created_at: new Date().toISOString()
    });

    // Clear related cache
    CacheService.clearPattern('products');

    const response: ApiResponse<Product> = {
      success: true,
      data: removeNullValues(newProduct),
      message: 'Product created successfully'
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('❌ Error creating product:', error);
    if (error instanceof Error && error.message.includes('Invalid category')) {
      throw error;
    }
    throw createError.internal('Failed to create product');
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  console.log('✏️ Updating product');
  const { id } = req.params;
  const updateData: UpdateProductDto = req.body;

  try {
    const productRepo = getProductRepository();
    
    // Check if product exists
    const existingProduct = await productRepo.findOne(id);
    if (!existingProduct) {
      throw createError.notFound('Product not found');
    }

    // If category is being updated, validate it exists
    if (updateData.category_id) {
      const categoryRepo = getCategoryRepository();
      const category = await categoryRepo.findOne(updateData.category_id.toString());
      if (!category) {
        throw createError.badRequest('Invalid category ID');
      }
    }

    // Prepare update data with type conversion
    const updatePayload: Partial<Product> = {
      ...updateData,
      category_id: updateData.category_id?.toString(),
      stock: updateData.stock_quantity,
      updated_at: new Date().toISOString()
    };

    // Remove undefined values
    Object.keys(updatePayload).forEach(key => {
      if (updatePayload[key as keyof Product] === undefined) {
        delete updatePayload[key as keyof Product];
      }
    });

    // Update the product
    const updatedProduct = await productRepo.update(id, updatePayload);

    if (!updatedProduct) {
      throw createError.internal('Failed to update product');
    }

    // Clear related cache
    CacheService.clearPattern('products');
    CacheService.del(CacheService.generateKey('product', id));

    const response: ApiResponse<Product> = {
      success: true,
      data: removeNullValues(updatedProduct),
      message: 'Product updated successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('❌ Error updating product:', error);
    if (error instanceof Error && (error.message.includes('not found') || error.message.includes('Invalid category'))) {
      throw error;
    }
    throw createError.internal('Failed to update product');
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  console.log('🗑️ Deleting product');
  const { id } = req.params;

  try {
    const productRepo = getProductRepository();
    
    // Check if product exists
    const existingProduct = await productRepo.findOne(id);
    if (!existingProduct) {
      throw createError.notFound('Product not found');
    }

    // Soft delete by setting is_active to false
    const updatedProduct = await productRepo.update(id, {
      is_active: false,
      updated_at: new Date().toISOString()
    });

    if (!updatedProduct) {
      throw createError.internal('Failed to delete product');
    }

    // Clear related cache
    CacheService.clearPattern('products');
    CacheService.del(CacheService.generateKey('product', id));

    const response: ApiResponse<null> = {
      success: true,
      data: null,
      message: 'Product deleted successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('❌ Error deleting product:', error);
    if (error instanceof Error && error.message.includes('not found')) {
      throw error;
    }
    throw createError.internal('Failed to delete product');
  }
};

export const getLowStockProducts = async (req: Request, res: Response): Promise<void> => {
  console.log('⚠️ Getting low stock products');
  const { threshold = 10 } = req.query;

  try {
    const productRepo = getProductRepository();
    
    const lowStockProducts = await productRepo.findLowStock(parseInt(threshold.toString()));

    const response: ApiResponse<Product[]> = {
      success: true,
      data: lowStockProducts.map(product => removeNullValues(product)),
      message: 'Low stock products retrieved successfully'
    };

    res.json(response);

  } catch (error) {
    console.error('❌ Error getting low stock products:', error);
    throw createError.internal('Failed to retrieve low stock products');
  }
};
