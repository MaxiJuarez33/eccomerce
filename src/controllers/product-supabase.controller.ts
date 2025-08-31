import { Request, Response } from 'express';
import { supabase } from '../config/supabase'; // TODO: migrate to repository pattern
import { createError } from '../middleware/error.middleware';
import { GetProductsQueryDto, CreateProductDto, UpdateProductDto } from '../dto/product.dto';
import { ApiResponse } from '../types';
import { CacheService, CACHE_TIMES } from '../services/cache.service';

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
  console.log('🛍️ Getting products with Supabase API');
  console.log('Query:', req.query);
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
      console.log('📦 Returning cached products');
      res.locals.cacheHit = true;
      res.json(cachedProducts);
      return;
    }

    // Si no está en cache, hacer query a Supabase
    console.log('🔍 Fetching products from Supabase');    // Select fields including image_folder for dynamic URL construction
    let query = supabase
      .from('products')
      .select(`
        id,
        name,
        description,
        slug,
        price,
        stock_quantity,
        sku,
        power,
        is_active,
        category_id,
        image_folder,
        categories(name)
      `);// Filter by category if provided
    if (category) {
      if (Array.isArray(category)) {
        query = query.in('category_id', category);
      } else {
        query = query.eq('category_id', category);
      }
    }

    // Filter only active products
    query = query.eq('is_active', true);

    // Search functionality
    if (safeSearch) {
      // Supabase OR syntax with escaped pattern
      const pattern = `%${safeSearch}%`;
      query = query.or(`name.ilike.${pattern},description.ilike.${pattern}`);
    }
    // Pagination
    const pageNum = safePage;
    const limitNum = safeLimit;
    const offset = (pageNum - 1) * limitNum;

    query = query
      .range(offset, offset + limitNum - 1)
      .order('id', { ascending: true });

    const { data: products, error, count } = await query;

    if (error) {
      console.error('❌ Supabase query error:', error);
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
    const { count: totalCount, error: countError } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    if (countError) {
      console.warn('⚠️ Could not get total count:', countError);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: processedProducts,
      meta: {
        total: totalCount || 0,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil((totalCount || 0) / limitNum)
      }
    };    // Almacenar en cache antes de enviar la respuesta
    CacheService.set(cacheKey, response, CACHE_TIMES.PRODUCTS);

    res.locals.cacheHit = false;
    res.json(response);
  } catch (error) {
    console.error('❌ Error in getProducts:', error);
    throw createError.internal('Error fetching products');
  }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  console.log('🛍️ Getting product by ID with Supabase API');
  const { id } = req.params;
  try {
    const { data: product, error } = await supabase
      .from('products')
      .select(`
        *,
        categories(name)
      `)
      .eq('id', id)
      .single();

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
    console.error('❌ Error in getProductById:', error);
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
  console.log('🛍️ Creating product with Supabase');
  
  try {    const {
      name,
      description,
      price,
      stock_quantity,
      sku,
      category_id,
      is_active = true,
      power
    }: CreateProductDto = req.body;

    // Generate slug from name
    const baseSlug = generateSlug(name);

    // Check if SKU already exists (if provided)
    if (sku) {
      const { data: skuCheck, error: skuError } = await supabase
        .from('products')
        .select('id')
        .eq('sku', sku)
        .single();

      if (skuError && skuError.code !== 'PGRST116') { // PGRST116 = no rows found
        console.error('❌ Error checking SKU:', skuError);
        throw createError.internal('Error checking SKU uniqueness');
      }

      if (skuCheck) {
        throw createError.conflict('Product with this SKU already exists', 'SKU_EXISTS');
      }
    }

    // Make slug unique if necessary
    let uniqueSlug = baseSlug;
    let slugCounter = 1;
    while (true) {
      const { data: slugCheck, error: slugError } = await supabase
        .from('products')
        .select('id')
        .eq('slug', uniqueSlug)
        .single();

      if (slugError && slugError.code !== 'PGRST116') {
        console.error('❌ Error checking slug:', slugError);
        throw createError.internal('Error checking slug uniqueness');
      }

      if (!slugCheck) break; // Slug is unique
      uniqueSlug = `${baseSlug}-${slugCounter}`;
      slugCounter++;
    }

    // Create product
    const { data: product, error: insertError } = await supabase
      .from('products')
      .insert({
        name,
        slug: uniqueSlug,
        description,
        price,
        stock_quantity,
        sku,
        category_id,
        is_active
      })
      .select()
      .single();    if (insertError) {
      console.error('❌ Error creating product:', insertError);
      console.error('❌ Supabase error details:', JSON.stringify(insertError, null, 2));
      throw createError.internal(`Error creating product: ${insertError.message}`);
    }

    // 🔧 FIX: Invalidar cache después de crear producto
    console.log('🧹 Invalidating products cache after create');
    CacheService.clearPattern('products');

    const response: ApiResponse<any> = {
      success: true,
      message: 'Product created successfully',
      data: product
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('❌ Error in createProduct:', error);
    throw error;
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  console.log('🛍️ Updating product with Supabase');
  const { id } = req.params;
  
  try {
    const updateData: UpdateProductDto = req.body;

    // Check if product exists
    const { data: existingProduct, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (productError || !existingProduct) {
      console.error('❌ Error finding product:', productError);
      throw createError.notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }

    // Generate new slug if name is being updated
    let slug = existingProduct.slug;
    if (updateData.name && updateData.name !== existingProduct.name) {
      const baseSlug = generateSlug(updateData.name);
      
      // Make slug unique
      let uniqueSlug = baseSlug;
      let slugCounter = 1;
      while (true) {
        const { data: slugCheck, error: slugError } = await supabase
          .from('products')
          .select('id')
          .eq('slug', uniqueSlug)
          .neq('id', id)
          .single();

        if (slugError && slugError.code !== 'PGRST116') {
          console.error('❌ Error checking slug:', slugError);
          throw createError.internal('Error checking slug uniqueness');
        }

        if (!slugCheck) break;
        uniqueSlug = `${baseSlug}-${slugCounter}`;
        slugCounter++;
      }
      slug = uniqueSlug;
    }

    // Check SKU uniqueness if being updated
    if (updateData.sku && updateData.sku !== existingProduct.sku) {
      const { data: skuCheck, error: skuError } = await supabase
        .from('products')
        .select('id')
        .eq('sku', updateData.sku)
        .neq('id', id)
        .single();

      if (skuError && skuError.code !== 'PGRST116') {
        console.error('❌ Error checking SKU:', skuError);
        throw createError.internal('Error checking SKU uniqueness');
      }

      if (skuCheck) {
        throw createError.conflict('Product with this SKU already exists', 'SKU_EXISTS');
      }
    }

    // Prepare update object
    const updateObject: any = {
      ...updateData,
      updated_at: new Date().toISOString()
    };

    // Add slug if name was updated
    if (updateData.name && updateData.name !== existingProduct.name) {
      updateObject.slug = slug;
    }

    // Update product
    const { data: updatedProduct, error: updateError } = await supabase
      .from('products')
      .update(updateObject)
      .eq('id', id)
      .select()
      .single();    if (updateError) {
      console.error('❌ Error updating product:', updateError);
      throw createError.internal('Error updating product');
    }    // 🔧 FIX: Invalidar cache después de actualizar producto
    console.log('🧹 Invalidating products cache after update');
    CacheService.clearPattern('products');

    const response: ApiResponse<any> = {
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in updateProduct:', error);
    throw error;
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  console.log('🛍️ Deleting product with Supabase');
  const { id } = req.params;
  
  try {
    // Check if product exists
    const { data: existingProduct, error: productError } = await supabase
      .from('products')
      .select('id, name')
      .eq('id', id)
      .single();

    if (productError || !existingProduct) {
      console.error('❌ Product not found for deletion:', productError);
      throw createError.notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }

    // Soft delete by setting is_active to false (recommended approach)
    const { data: deletedProduct, error: deleteError } = await supabase
      .from('products')
      .update({ 
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('id, name')
      .single();    if (deleteError) {
      console.error('❌ Error deleting product:', deleteError);
      throw createError.internal('Error deleting product');
    }

    // 🔧 FIX: Invalidar cache después de eliminar producto
    console.log('🧹 Invalidating products cache after delete');
    CacheService.clearPattern('products');

    const response: ApiResponse<any> = {
      success: true,
      message: 'Product deleted successfully',
      data: {
        id: deletedProduct.id,
        name: deletedProduct.name
      }
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in deleteProduct:', error);
    throw error;
  }
};
