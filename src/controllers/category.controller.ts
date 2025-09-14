import { Request, Response } from 'express';

import { supabase, log } from '../config';
import { GetCategoriesQueryDto, CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { createError } from '../middleware';
import { categoryRepository } from '../repositories';
import { CacheService, CACHE_TIMES, invalidateCache } from '../services';
import { ApiResponse } from '../types';
import { ErrorCode } from '../types/error-codes';
import { CategoryBase, buildPaginatedResponse } from '../types/domain';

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
  log.debug('Fetching categories', { module: 'category', query: req.query });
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
      log.debug('Categories cache hit', { module: 'category' });
      res.locals.cacheHit = true;
      res.json(cachedCategories);
      return;
    }
    const pageNum = parseInt(page.toString()) || 1;
    const limitNum = parseInt(limit.toString()) || 50;
    const { data: categories, error } = await categoryRepository.findMany({ search, page: pageNum, limit: limitNum, parent_id });
    if (error) {
      log.error('Error querying categories', { error, module: 'category' });
      throw createError.internal('Error fetching categories');
    }
    const { count: totalCount, error: countError } = await categoryRepository.countAll();
    if (countError) {
      log.warn('Could not get categories count', { error: countError, module: 'category' });
    }

    const response = buildPaginatedResponse<CategoryBase>({
      data: (categories || []) as CategoryBase[],
      total: totalCount || 0,
      page: pageNum,
      limit: limitNum
    });    // Almacenar en cache
    // Guardar en cache
    CacheService.set(cacheKey, response, CACHE_TIMES.CATEGORIES);

    res.locals.cacheHit = false;
    res.json(response);
  } catch (error) {
  log.error('Error in getCategories', { error, module: 'category' });
    throw createError.internal('Error fetching categories');
  }
};

export const getCategoryById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  log.debug('Fetching category by id', { module: 'category', id });

  try {
    const { data: category, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !category) {
      throw createError.notFound('Category not found');
    }
    const response: ApiResponse<CategoryBase> = {
      success: true,
      data: category as CategoryBase
    };

    res.json(response);
  } catch (error) {
  log.error('Error in getCategoryById', { error, module: 'category', id });
    throw error;
  }
};

// Admin functions
export const createCategory = async (req: Request, res: Response): Promise<void> => {
  log.debug('Creating category', { module: 'category' });
  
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
    // Loop to ensure unique slug with explicit safety break instead of constant condition
    for (;;) {
      const { data: slugCheck, error: slugError } = await supabase.from('categories').select('id').eq('slug', uniqueSlug).single();
      if (slugError && (slugError as any).code !== 'PGRST116') {
        log.error('Error checking slug', { error: slugError });
        throw createError.internal('Error checking slug uniqueness');
      }
      if (!slugCheck) break;
      uniqueSlug = `${baseSlug}-${slugCounter}`;
      slugCounter++;
      if (slugCounter > 50) { // safety guard to avoid infinite loop
        log.warn('Slug generation loop exceeded 50 attempts', { baseSlug });
        break;
      }
    }
  const category = await categoryRepository.createCategory({ name, description, parent_id });

    const response: ApiResponse<CategoryBase> = {
      success: true,
      message: 'Category created successfully',
      data: category as CategoryBase
    };    // Invalidate cache for categories
  invalidateCache.categories();

    res.status(201).json(response);
  } catch (error) {
  log.error('Error in createCategory', { error, module: 'category' });
    throw error;
  }
};

export const updateCategory = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  log.debug('Updating category', { module: 'category', id });
  
  try {
    const updateData: UpdateCategoryDto = req.body;

    // Check if category exists
  const { data: existingCategory, error: categoryError } = await supabase.from('categories').select('*').eq('id', id).single();

    if (categoryError || !existingCategory) {
      console.error('❌ Error finding category:', categoryError);
  throw createError.notFound('Category not found');
    }

    // Generate new slug if name is being updated
    let slug = existingCategory.slug;
    if (updateData.name && updateData.name !== existingCategory.name) {
      const baseSlug = generateSlug(updateData.name);
      
      // Make slug unique
      let uniqueSlug = baseSlug;
      let slugCounter = 1;
      for (;;) {
        const { data: slugCheck, error: slugError } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', uniqueSlug)
          .neq('id', id)
          .single();

        if (slugError && slugError.code !== 'PGRST116') {
          log.error('Error checking slug', { error: slugError, module: 'category' });
          throw createError.internal('Error checking slug uniqueness');
        }

        if (!slugCheck) break;
        uniqueSlug = `${baseSlug}-${slugCounter}`;
        slugCounter++;
        if (slugCounter > 50) {
          log.warn('Slug update loop exceeded 50 attempts', { baseSlug });
          break;
        }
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
  const { data: updatedCategory, error: updateError } = await supabase.from('categories').update(updateObject).eq('id', id).select().single<CategoryBase>();

    if (updateError) {
  log.error('Error updating category', { error: updateError, id, module: 'category' });
      throw createError.internal('Error updating category');
    }

    const response: ApiResponse<CategoryBase> = {
      success: true,
      message: 'Category updated successfully',
      data: updatedCategory as CategoryBase
    };    // Invalidate cache for categories
  invalidateCache.categories();

    res.json(response);
  } catch (error) {
  log.error('Error in updateCategory', { error, id, module: 'category' });
    throw error;
  }
};

export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  log.debug('Deleting category', { module: 'category', id });

  try {
    // Check if category exists
  const { data: existingCategory, error: categoryError } = await supabase.from('categories').select('id, name').eq('id', id).single();

    if (categoryError || !existingCategory) {
  log.warn('Category not found for deletion', { error: categoryError, id, module: 'category' });
  throw createError.notFound('Category not found');
    }

    // Check if category has products associated with it
  const { data: productsUsingCategory, error: productsError } = await supabase.from('products').select('id').eq('category_id', id).limit(1);

    if (productsError) {
  log.error('Error checking category usage', { error: productsError, id, module: 'category' });
      throw createError.internal('Error checking category usage');
    }    if (productsUsingCategory && productsUsingCategory.length > 0) {
  throw createError.badRequest('Cannot delete category that has products associated with it', ErrorCode.CATEGORY_IN_USE);
    }

    // Note: Skipping subcategory check since parent_id column doesn't exist in current schema
    // This can be added later if hierarchical categories are needed

    // Delete category (hard delete since categories should be manageable)
  const { error: deleteError } = await supabase.from('categories').delete().eq('id', id);

    if (deleteError) {
  log.error('Error deleting category', { error: deleteError, id, module: 'category' });
      throw createError.internal('Error deleting category');
    }

    const response: ApiResponse<Pick<CategoryBase,'id'|'name'>> = {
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
  log.error('Error in deleteCategory', { error, id, module: 'category' });
    throw error;
  }
};
