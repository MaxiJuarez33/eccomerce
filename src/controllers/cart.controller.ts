import { Request, Response } from 'express';
import { supabase, log } from '../config';
import { cartRepository } from '../repositories';
import { createError } from '../middleware/error.middleware';

// Simplified cart controller using Supabase
export const getCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }    // Get cart items from Supabase with proper relations
  const items = await cartRepository.listItems(String(userId));
  const processedItems = items.map((item: any) => ({
      ...item,
      products: {
        ...item.products,
        image_url: item.products.image_folder 
          ? `/images/${item.products.image_folder}/${item.products.image_folder}_01.jpeg`
          : null
      }
    })) || [];

    res.json({
      success: true,
      data: {
        items: processedItems,
        total: processedItems.reduce((sum: number, item: any) => sum + (item.quantity * item.products.price), 0)
      }
    });
  } catch (error) {
    throw error;
  }
};

export const addToCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const { product_id, quantity = 1 } = req.body;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

    if (!product_id) {
      throw createError.badRequest('Product ID is required');
    }

  const data = await cartRepository.addItem(String(userId), product_id, quantity);

    res.json({
      success: true,
      message: 'Item added to cart',
  data
    });
  } catch (error) {
    throw error;
  }
};

export const updateCartItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const { id } = req.params;
    const { quantity } = req.body;    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

  const updated = await cartRepository.updateItemQuantity(String(userId), id, quantity);
  if (!updated) throw createError.notFound('Cart item not found or does not belong to user');

    res.json({
      success: true,
      message: 'Cart item updated',
  data: updated
    });
  } catch (error) {
    throw error;
  }
};

export const removeFromCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const { id } = req.params;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

  await cartRepository.removeItem(String(userId), id);

    res.json({
      success: true,
      message: 'Item removed from cart'
    });
  } catch (error) {
    throw error;
  }
};

export const clearCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }

  await cartRepository.clear(String(userId));

    res.json({
      success: true,
      message: 'Cart cleared'
    });
  } catch (error) {
    throw error;
  }
};