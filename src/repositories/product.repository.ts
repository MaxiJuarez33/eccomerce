import { supabase } from '../config/supabase';

export interface ProductFilter {
  category?: string | string[];
  search?: string;
  page: number;
  limit: number;
}

export class ProductRepository {
  async findMany(filter: ProductFilter) {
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

    return await query; // { data, error, count }
  }

  async findById(id: string | number) {
    return await supabase
      .from('products')
      .select(`*, categories(name)`) // join category name
      .eq('id', id)
      .single();
  }
}

export const productRepository = new ProductRepository();
