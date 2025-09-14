import { supabase, log } from '../config';
import { CreateCategoryDto, UpdateCategoryDto, GetCategoriesQueryDto } from '../dto/category.dto';
import { createError } from '../middleware';
import { ErrorCode } from '../types/error-codes';
import { CategoryBase } from '../types/domain';

export interface CategoryFilter extends GetCategoriesQueryDto {}

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class CategoryRepository {
  async findMany(filter: CategoryFilter) { // TODO: add typed paginated wrapper later
    let query = supabase.from('categories').select('*');

    if (filter.parent_id !== undefined) {
      query = query.eq('parent_id', filter.parent_id);
    }
    if (filter.search) {
      const pattern = `%${filter.search}%`;
      query = query.or(`name.ilike.${pattern},description.ilike.${pattern}`);
    }
    const page = filter.page || 1;
    const limit = filter.limit || 50;
    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1).order('name', { ascending: true });
    return query; // { data, error }
  }

  async countAll() {
    return supabase.from('categories').select('*', { count: 'exact', head: true });
  }

  private async generateUniqueSlug(baseSlug: string, excludeId?: number) {
    let uniqueSlug = baseSlug;
    let counter = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      let q = supabase.from('categories').select('id').eq('slug', uniqueSlug).limit(1).single();
      if (excludeId) {
        q = supabase.from('categories').select('id').eq('slug', uniqueSlug).neq('id', excludeId).limit(1).single();
      }
      const { data, error } = await q;
      if (error && (error as any).code !== 'PGRST116') {
        log.error('Error checking category slug', { error, slug: uniqueSlug });
        throw createError.internal('Error checking category slug');
      }
      if (!data) break;
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }
    return uniqueSlug;
  }

  async findById(id: number): Promise<{ data: CategoryBase | null; error: any }> {
    return supabase.from('categories').select('*').eq('id', id).single<CategoryBase>();
  }

  async createCategory(dto: CreateCategoryDto): Promise<CategoryBase> {
    const baseSlug = generateSlug(dto.name);
    const uniqueSlug = await this.generateUniqueSlug(baseSlug);

    const insert = { name: dto.name, slug: uniqueSlug, description: dto.description, parent_id: dto.parent_id };
  const { data, error } = await supabase.from('categories').insert(insert).select().single<CategoryBase>();
    if (error) {
      log.error('Error creating category', { error });
      throw createError.internal('Error creating category');
    }
    return data;
  }

  async updateCategory(id: number, dto: UpdateCategoryDto): Promise<CategoryBase> {
    const { data: existing, error: existingError } = await supabase.from('categories').select('*').eq('id', id).single<CategoryBase>();
    if (existingError || !existing) {
      throw createError.notFound('Category not found', ErrorCode.NOT_FOUND);
    }
    const update: any = { ...dto, updated_at: new Date().toISOString() };
    if (dto.name && dto.name !== existing.name) {
      const baseSlug = generateSlug(dto.name);
      update.slug = await this.generateUniqueSlug(baseSlug, id);
    }
  const { data: updated, error: updateError } = await supabase.from('categories').update(update).eq('id', id).select().single<CategoryBase>();
    if (updateError) {
      log.error('Error updating category', { error: updateError, id });
      throw createError.internal('Error updating category');
    }
    return updated;
  }

  async deleteCategory(id: number): Promise<Pick<CategoryBase,'id'|'name'>> {
    const { data: existing, error: existingError } = await supabase.from('categories').select('id,name').eq('id', id).single<{ id: CategoryBase['id']; name: string }>();
    if (existingError || !existing) {
      throw createError.notFound('Category not found', ErrorCode.NOT_FOUND);
    }
    // Check usage in products
    const { data: inUse, error: prodErr } = await supabase.from('products').select('id').eq('category_id', id).limit(1);
    if (prodErr) {
      log.error('Error checking category usage', { error: prodErr });
      throw createError.internal('Error checking category usage');
    }
    if (inUse && inUse.length > 0) {
      throw createError.badRequest('Cannot delete category that has products associated with it', ErrorCode.CATEGORY_IN_USE);
    }
    const { error: delErr } = await supabase.from('categories').delete().eq('id', id);
    if (delErr) {
      log.error('Error deleting category', { error: delErr });
      throw createError.internal('Error deleting category');
    }
    return { id: existing.id, name: existing.name } as Pick<CategoryBase,'id'|'name'>;
  }
}

export const categoryRepository = new CategoryRepository();
