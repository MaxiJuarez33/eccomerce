import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { createError } from '../middleware/error.middleware';
import { GetCategoriesQueryDto, CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { ApiResponse } from '../types';
import { CacheService, CACHE_TIMES, invalidateCache } from '../services/cache.service';

// Helper function to generate slug from category name
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Public function to get all categories (for product filtering)
export const getCategories = async (req: Request, res: Response): Promise<void> => {
  console.log('📂 Getting categories with Supabase API');
  console.log('Query:', req.query);
  const { search, page = 1, limit = 50, parent_id }: GetCategoriesQueryDto = req.query as any;
  
  try {
    // Generar clave de cache
    const cacheKey = CacheService.generateKey(
      'categories',
      search || 'none',
      page.toString(),
      limit.toString(),
      parent_id?.toString() || 'none'
    );    // Verificar cache primero
    const cachedCategories = CacheService.get(cacheKey);
    if (cachedCategories) {
      console.log('📦 Returning cached categories');
      res.locals.cacheHit = true;
      res.json(cachedCategories);
      return;
    }

    console.log('🔍 Fetching categories from Supabase');
    
    let query = supabase
      .from('categories')
      .select('*');

    // Filter by parent category if provided
    if (parent_id !== undefined) {
      query = query.eq('parent_id', parent_id);
    }

    // Search functionality
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // Pagination
    const pageNum = parseInt(page.toString()) || 1;
    const limitNum = parseInt(limit.toString()) || 50;
    const offset = (pageNum - 1) * limitNum;

    query = query
      .range(offset, offset + limitNum - 1)
      .order('name', { ascending: true });

    const { data: categories, error } = await query;

    if (error) {
      console.error('❌ Supabase query error:', error);
      throw createError.internal('Error fetching categories');
    }

    // Get total count for pagination
    const { count: totalCount, error: countError } = await supabase
      .from('categories')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.warn('⚠️ Could not get total count:', countError);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: categories || [],
      meta: {
        total: totalCount || 0,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil((totalCount || 0) / limitNum)
      }
    };    // Almacenar en cache
    // Guardar en cache
    CacheService.set(cacheKey, response, CACHE_TIMES.CATEGORIES);

    res.locals.cacheHit = false;
    res.json(response);
  } catch (error) {
    console.error('❌ Error in getCategories:', error);
    throw createError.internal('Error fetching categories');
  }
};

export const getCategoryById = async (req: Request, res: Response): Promise<void> => {
  console.log('📂 Getting category by ID with Supabase API');
  const { id } = req.params;

  try {
    const { data: category, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !category) {
      throw createError.notFound('Category not found');
    }

    const response: ApiResponse<any> = {
      success: true,
      data: category
    };

    res.json(response);
  } catch (error) {
    console.error('❌ Error in getCategoryById:', error);
    throw error;
  }
};

// Admin functions
export const createCategory = async (req: Request, res: Response): Promise<void> => {
  console.log('📂 Creating category with Supabase');
  
  try {
    const {
      name,
      description,
      parent_id
    }: CreateCategoryDto = req.body;

    // Generate slug from name
    const baseSlug = generateSlug(name);

    // Make slug unique if necessary
    let uniqueSlug = baseSlug;
    let slugCounter = 1;
    while (true) {
      const { data: slugCheck, error: slugError } = await supabase
        .from('categories')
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

    // Create category
    const { data: category, error: insertError } = await supabase
      .from('categories')
      .insert({
        name,
        slug: uniqueSlug,
        description,
        parent_id
      })
      .select()
      .single();

    if (insertError) {
      console.error('❌ Error creating category:', insertError);
      console.error('❌ Supabase error details:', JSON.stringify(insertError, null, 2));
      throw createError.internal(`Error creating category: ${insertError.message}`);
    }

    const response: ApiResponse<any> = {
      success: true,
      message: 'Category created successfully',
      data: category
    };    // Invalidate cache for categories
    invalidateCache.categories();

    res.status(201).json(response);
  } catch (error) {
    console.error('❌ Error in createCategory:', error);
    throw error;
  }
};

export const updateCategory = async (req: Request, res: Response): Promise<void> => {
  console.log('📂 Updating category with Supabase');
  const { id } = req.params;
  
  try {
    const updateData: UpdateCategoryDto = req.body;

    // Check if category exists
    const { data: existingCategory, error: categoryError } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .single();

    if (categoryError || !existingCategory) {
      console.error('❌ Error finding category:', categoryError);
      throw createError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
    }

    // Generate new slug if name is being updated
    let slug = existingCategory.slug;
    if (updateData.name && updateData.name !== existingCategory.name) {
      const baseSlug = generateSlug(updateData.name);
      
      // Make slug unique
      let uniqueSlug = baseSlug;
      let slugCounter = 1;
      while (true) {
        const { data: slugCheck, error: slugError } = await supabase
          .from('categories')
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

    // Prepare update object
    const updateObject: any = {
      ...updateData,
      updated_at: new Date().toISOString()
    };

    // Add slug if name was updated
    if (updateData.name && updateData.name !== existingCategory.name) {
      updateObject.slug = slug;
    }

    // Update category
    const { data: updatedCategory, error: updateError } = await supabase
      .from('categories')
      .update(updateObject)
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('❌ Error updating category:', updateError);
      throw createError.internal('Error updating category');
    }

    const response: ApiResponse<any> = {
      success: true,
      message: 'Category updated successfully',
      data: updatedCategory
    };    // Invalidate cache for categories
    invalidateCache.categories();

    res.json(response);
  } catch (error) {
    console.error('❌ Error in updateCategory:', error);
    throw error;
  }
};

export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  console.log('📂 Deleting category with Supabase');
  const { id } = req.params;

  try {
    // Check if category exists
    const { data: existingCategory, error: categoryError } = await supabase
      .from('categories')
      .select('id, name')
      .eq('id', id)
      .single();

    if (categoryError || !existingCategory) {
      console.error('❌ Category not found for deletion:', categoryError);
      throw createError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
    }

    // Check if category has products associated with it
    const { data: productsUsingCategory, error: productsError } = await supabase
      .from('products')
      .select('id')
      .eq('category_id', id)
      .limit(1);

    if (productsError) {
      console.error('❌ Error checking category usage:', productsError);
      throw createError.internal('Error checking category usage');
    }    if (productsUsingCategory && productsUsingCategory.length > 0) {
      throw createError.badRequest('Cannot delete category that has products associated with it', 'CATEGORY_IN_USE');
    }

    // Note: Skipping subcategory check since parent_id column doesn't exist in current schema
    // This can be added later if hierarchical categories are needed

    // Delete category (hard delete since categories should be manageable)
    const { error: deleteError } = await supabase
      .from('categories')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('❌ Error deleting category:', deleteError);
      throw createError.internal('Error deleting category');
    }

    const response: ApiResponse<any> = {
      success: true,
      message: 'Category deleted successfully',
      data: {
        id: existingCategory.id,
        name: existingCategory.name
      }
    };    // Invalidate cache for categories
    invalidateCache.categories();

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in deleteCategory:', error);
    throw error;
  }
};
