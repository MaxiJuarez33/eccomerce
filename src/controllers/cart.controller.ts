import { Request, Response } from 'express';
import { supabase } from '../config/supabase';
import { createError } from '../middleware/error.middleware';

// Simplified cart controller using Supabase
export const getCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      throw createError.unauthorized('User not authenticated');
    }    // Get cart items from Supabase with proper relations
    const { data, error } = await supabase
      .from('cart_items')
      .select(`
        *,        products (
          id,
          name,
          price,
          image_folder
        ),
        carts!inner (
          user_id
        )
      `)
      .eq('carts.user_id', userId);    if (error) {
      throw createError.badRequest(`Database error: ${error.message}`);
    }    // Process the cart items to include constructed image URL
    const processedItems = data?.map((item: any) => ({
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

    // First, find or create a cart for this user
    let { data: cart, error: cartError } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (cartError && cartError.code === 'PGRST116') {
      // Cart doesn't exist, create one
      const { data: newCart, error: insertError } = await supabase
        .from('carts')
        .insert({ user_id: userId })
        .select('id')
        .single();

      if (insertError) {
        throw createError.badRequest(`Database error: ${insertError.message}`);
      }
      cart = newCart;
    } else if (cartError) {
      throw createError.badRequest(`Database error: ${cartError.message}`);
    }

    if (!cart) {
      throw createError.internal('Failed to get or create cart');
    }

    // Check if item already exists in cart
    const { data: existingItem, error: checkError } = await supabase
      .from('cart_items')
      .select('*')
      .eq('cart_id', cart.id)
      .eq('product_id', product_id)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      throw createError.badRequest(`Database error: ${checkError.message}`);
    }

    let result;
    if (existingItem) {
      // Update quantity
      const { data, error } = await supabase
        .from('cart_items')
        .update({ quantity: existingItem.quantity + quantity })
        .eq('id', existingItem.id)
        .select()
        .single();
      
      result = { data, error };
    } else {
      // Insert new item
      const { data, error } = await supabase
        .from('cart_items')
        .insert({
          cart_id: cart.id,
          product_id: product_id,
          quantity
        })
        .select()
        .single();
      
      result = { data, error };
    }

    if (result.error) {
      throw createError.badRequest(`Database error: ${result.error.message}`);
    }

    res.json({
      success: true,
      message: 'Item added to cart',
      data: result.data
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

    // Get the user's cart (use the most recent one if multiple exist)
    const { data: carts, error: cartError } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (cartError) {
      throw createError.badRequest(`Database error: ${cartError.message}`);
    }    if (!carts || carts.length === 0) {
      throw createError.badRequest('No cart found for user');
    }

    const cart = carts[0];

    // Update the cart item, ensuring it belongs to the user's cart
    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', id)
      .eq('cart_id', cart.id)
      .select();

    if (error) {
      throw createError.badRequest(`Database error: ${error.message}`);
    }

    if (!data || data.length === 0) {
      throw createError.notFound('Cart item not found or does not belong to user');
    }

    res.json({
      success: true,
      message: 'Cart item updated',
      data: data[0]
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

    // Get the user's cart (use the most recent one if multiple exist)
    const { data: carts, error: cartError } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (cartError) {
      throw createError.badRequest(`Database error: ${cartError.message}`);
    }

    if (!carts || carts.length === 0) {
      throw createError.badRequest('No cart found for user');
    }

    const cart = carts[0];

    // Delete the cart item, ensuring it belongs to the user's cart
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', id)
      .eq('cart_id', cart.id);

    if (error) {
      throw createError.badRequest(`Database error: ${error.message}`);
    }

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

    // Get the user's cart (use the most recent one if multiple exist)
    const { data: carts, error: cartError } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (cartError) {
      throw createError.badRequest(`Database error: ${cartError.message}`);
    }

    if (!carts || carts.length === 0) {
      throw createError.badRequest('No cart found for user');
    }

    const cart = carts[0];

    // Delete all items from the user's cart
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cart.id);

    if (error) {
      throw createError.badRequest(`Database error: ${error.message}`);
    }

    res.json({
      success: true,
      message: 'Cart cleared'
    });
  } catch (error) {
    throw error;
  }
};