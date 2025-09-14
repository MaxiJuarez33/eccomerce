import { supabase, log } from '../config';
import { createError } from '../middleware';
import { ErrorCode } from '../types/error-codes';

export interface WishlistItemRecord {
  id: number;
  user_id: number;
  product_id: number;
  created_at: string;
  products?: {
    id: number;
    name: string;
    slug: string;
    price: number;
    stock_quantity: number;
    is_active: boolean;
  };
}

export class WishlistRepository {
  async getUserWishlist(userId: number) {
    return supabase
      .from('wishlist')
      .select(`
        id,
        product_id,
        created_at,
        products (
          id,
          name,
          slug,
          price,
          stock_quantity,
          is_active
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
  }

  async exists(userId: number, productId: number) {
    return supabase
      .from('wishlist')
      .select('id')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .single();
  }

  async productActive(productId: number) {
    return supabase
      .from('products')
      .select('id, name, is_active')
      .eq('id', productId)
      .eq('is_active', true)
      .single();
  }

  async addItem(userId: number, productId: number) {
    const { data: existing } = await this.exists(userId, productId);
    if (existing) {
      throw createError.conflict('Product already in wishlist', ErrorCode.WISHLIST_DUPLICATE_ITEM);
    }

    const { data: product, error: productError } = await this.productActive(productId);
    if (productError || !product) {
      throw createError.notFound('Product not found or inactive', ErrorCode.PRODUCT_NOT_FOUND_OR_INACTIVE);
    }

    const { data: wishlistItem, error: insertError } = await supabase
      .from('wishlist')
      .insert({ user_id: userId, product_id: productId })
      .select()
      .single();

    if (insertError) {
      log.error('Error adding item to wishlist', { error: insertError, userId, productId, module: 'wishlist' });
      throw createError.internal('Error adding product to wishlist', ErrorCode.WISHLIST_ADD_ERROR);
    }

    return wishlistItem;
  }

  async removeItem(userId: number, wishlistItemId: number) {
    const { data: existingItem, error: fetchError } = await supabase
      .from('wishlist')
      .select('id, product_id')
      .eq('id', wishlistItemId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingItem) {
      throw createError.notFound('Wishlist item not found', ErrorCode.WISHLIST_ITEM_NOT_FOUND);
    }

    const { error: deleteError } = await supabase
      .from('wishlist')
      .delete()
      .eq('id', wishlistItemId)
      .eq('user_id', userId);

    if (deleteError) {
      log.error('Error removing wishlist item', { error: deleteError, userId, wishlistItemId, module: 'wishlist' });
      throw createError.internal('Error removing product from wishlist', ErrorCode.WISHLIST_REMOVE_ERROR);
    }

    return existingItem;
  }

  async clearUserWishlist(userId: number) {
    const { error: deleteError } = await supabase
      .from('wishlist')
      .delete()
      .eq('user_id', userId);

    if (deleteError) {
      log.error('Error clearing wishlist', { error: deleteError, userId, module: 'wishlist' });
      throw createError.internal('Error clearing wishlist', ErrorCode.WISHLIST_CLEAR_ERROR);
    }
    return true;
  }
}

export const wishlistRepository = new WishlistRepository();
