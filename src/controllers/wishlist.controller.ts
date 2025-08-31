import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { createError } from '../middleware/error.middleware';
import { ApiResponse } from '../types';

/**
 * Obtener la wishlist del usuario autenticado
 */
export const getWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

    console.log(`📋 Getting wishlist for user: ${userId}`);

    // Obtener wishlist con detalles de productos
    const { data: wishlistItems, error } = await supabase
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

    if (error) {
      console.error('❌ Error fetching wishlist:', error);
      throw createError.internal('Error fetching wishlist');
    }

    const response: ApiResponse = {
      success: true,
      data: {
        items: wishlistItems || [],
        total_items: wishlistItems?.length || 0
      },
      message: 'Wishlist retrieved successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in getWishlist:', error);
    throw error;
  }
};

/**
 * Agregar producto a la wishlist
 */
export const addToWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { product_id } = req.body;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

    console.log(`💖 Adding product ${product_id} to wishlist for user: ${userId}`);

    // Verificar que el producto existe y está activo
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name, is_active')
      .eq('id', product_id)
      .eq('is_active', true)
      .single();

    if (productError || !product) {
      throw createError.notFound('Product not found or inactive');
    }

    // Verificar si el producto ya está en la wishlist
    const { data: existingItem } = await supabase
      .from('wishlist')
      .select('id')
      .eq('user_id', userId)
      .eq('product_id', product_id)
      .single();

    if (existingItem) {
      throw createError.conflict('Product already in wishlist');
    }

    // Agregar a wishlist
    const { data: wishlistItem, error: insertError } = await supabase
      .from('wishlist')
      .insert({
        user_id: userId,
        product_id: product_id
      })
      .select()
      .single();

    if (insertError) {
      console.error('❌ Error adding to wishlist:', insertError);
      throw createError.internal('Error adding product to wishlist');
    }

    console.log(`✅ Product ${product_id} added to wishlist successfully`);

    const response: ApiResponse = {
      success: true,
      data: wishlistItem,
      message: 'Product added to wishlist successfully'
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('❌ Error in addToWishlist:', error);
    throw error;
  }
};

/**
 * Remover producto de la wishlist
 */
export const removeFromWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const wishlistItemId = parseInt(req.params.id);

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

    if (isNaN(wishlistItemId)) {
      throw createError.badRequest('Invalid wishlist item ID');
    }

    console.log(`🗑️ Removing wishlist item ${wishlistItemId} for user: ${userId}`);

    // Verificar que el item existe y pertenece al usuario
    const { data: existingItem, error: fetchError } = await supabase
      .from('wishlist')
      .select('id, product_id')
      .eq('id', wishlistItemId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingItem) {
      throw createError.notFound('Wishlist item not found');
    }

    // Eliminar de wishlist
    const { error: deleteError } = await supabase
      .from('wishlist')
      .delete()
      .eq('id', wishlistItemId)
      .eq('user_id', userId);

    if (deleteError) {
      console.error('❌ Error removing from wishlist:', deleteError);
      throw createError.internal('Error removing product from wishlist');
    }

    console.log(`✅ Wishlist item ${wishlistItemId} removed successfully`);

    const response: ApiResponse = {
      success: true,
      message: 'Product removed from wishlist successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in removeFromWishlist:', error);
    throw error;
  }
};

/**
 * Limpiar toda la wishlist del usuario
 */
export const clearWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

    console.log(`🧹 Clearing wishlist for user: ${userId}`);

    // Eliminar todos los items de la wishlist del usuario
    const { error: deleteError } = await supabase
      .from('wishlist')
      .delete()
      .eq('user_id', userId);

    if (deleteError) {
      console.error('❌ Error clearing wishlist:', deleteError);
      throw createError.internal('Error clearing wishlist');
    }

    console.log(`✅ Wishlist cleared successfully for user: ${userId}`);

    const response: ApiResponse = {
      success: true,
      message: 'Wishlist cleared successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in clearWishlist:', error);
    throw error;
  }
};
