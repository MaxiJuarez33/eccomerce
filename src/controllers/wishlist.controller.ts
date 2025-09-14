import { Request, Response } from 'express';

import { log } from '../config';
import { createError } from '../middleware';
import { wishlistRepository } from '../repositories';
import { buildSingleResponse } from '../types/domain';

/**
 * Obtener la wishlist del usuario autenticado
 */
export const getWishlist = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

  log.debug('Getting wishlist for user', { module: 'wishlist', userId });

    const { data: wishlistItems, error } = await wishlistRepository.getUserWishlist(userId);
    if (error) {
      log.error('Error fetching wishlist', { error, module: 'wishlist', userId });
      throw createError.internal('Error fetching wishlist');
    }

    res.status(200).json(buildSingleResponse({
      items: wishlistItems || [],
      total_items: wishlistItems?.length || 0
    }, 'Wishlist retrieved successfully')); 
  } catch (error) {
    log.error('Error in getWishlist', { error, module: 'wishlist' });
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

  log.debug('Adding product to wishlist', { module: 'wishlist', userId, product_id });

    // Verificar que el producto existe y está activo
  const wishlistItem = await wishlistRepository.addItem(userId, product_id);

  log.success('Product added to wishlist', { module: 'wishlist', userId, product_id });

    res.status(201).json(buildSingleResponse(wishlistItem, 'Product added to wishlist successfully'));
  } catch (error) {
    const userId = (req as any).user?.id;
    log.error('Error in addToWishlist', { error, module: 'wishlist', userId });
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

  log.debug('Removing wishlist item', { module: 'wishlist', userId, wishlistItemId });

  await wishlistRepository.removeItem(userId, wishlistItemId);

  log.success('Wishlist item removed', { module: 'wishlist', userId, wishlistItemId });

    res.status(200).json(buildSingleResponse(null, 'Product removed from wishlist successfully'));
  } catch (error) {
    const userId = (req as any).user?.id;
    const wishlistItemId = parseInt(req.params.id);
    log.error('Error in removeFromWishlist', { error, module: 'wishlist', userId, wishlistItemId });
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

  log.debug('Clearing wishlist for user', { module: 'wishlist', userId });

  await wishlistRepository.clearUserWishlist(userId);

  log.success('Wishlist cleared', { module: 'wishlist', userId });

    res.status(200).json(buildSingleResponse(null, 'Wishlist cleared successfully'));
  } catch (error) {
    const userId = (req as any).user?.id;
    log.error('Error in clearWishlist', { error, module: 'wishlist', userId });
    throw error;
  }
};
