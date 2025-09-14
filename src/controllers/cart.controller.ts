import { Request, Response } from 'express';

import { createError } from '../middleware/error.middleware';
import { cartRepository } from '../repositories';
import { buildSingleResponse } from '../types/domain';

// Simplified cart controller using Supabase
export const getCart = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) throw createError.unauthorized('User not authenticated');
  const items = await cartRepository.listItems(String(userId));
  const processedItems = (items || []).map((item: any) => ({
    ...item,
    products: {
      ...item.products,
      image_url: item.products.image_folder
        ? `/images/${item.products.image_folder}/${item.products.image_folder}_01.jpeg`
        : null
    }
  }));
  res.json(buildSingleResponse({
    items: processedItems,
    total: processedItems.reduce((sum: number, item: any) => sum + item.quantity * item.products.price, 0)
  }));
};

export const addToCart = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  const { product_id, quantity = 1 } = req.body;
  if (!userId) throw createError.unauthorized('User not authenticated');
  if (!product_id) throw createError.badRequest('Product ID is required');
  const data = await cartRepository.addItem(String(userId), product_id, quantity);
  res.json(buildSingleResponse(data, 'Item added to cart'));
};

export const updateCartItem = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  const { id } = req.params;
  const { quantity } = req.body;
  if (!userId) throw createError.unauthorized('User not authenticated');
  const updated = await cartRepository.updateItemQuantity(String(userId), id, quantity);
  if (!updated) throw createError.notFound('Cart item not found or does not belong to user');
  res.json(buildSingleResponse(updated, 'Cart item updated'));
};

export const removeFromCart = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  const { id } = req.params;
  if (!userId) throw createError.unauthorized('User not authenticated');
  await cartRepository.removeItem(String(userId), id);
  res.json(buildSingleResponse(null, 'Item removed from cart'));
};

export const clearCart = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) throw createError.unauthorized('User not authenticated');
  await cartRepository.clear(String(userId));
  res.json(buildSingleResponse(null, 'Cart cleared'));
};