import { supabase, log } from '../config';

export class CartRepository {
  async getUserCartId(userId: string): Promise<string> {
    const { data: cart, error } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    if (error && error.code !== 'PGRST116') throw new Error(`Error fetching cart: ${error.message}`);
    if (!cart) {
      const { data: newCart, error: createError } = await supabase
        .from('carts')
        .insert({ user_id: userId })
        .select('id')
        .single();
      if (createError) throw new Error(`Error creating cart: ${createError.message}`);
      return newCart.id;
    }
    return cart.id;
  }

  async listItems(userId: string) {
    const { data, error } = await supabase
      .from('cart_items')
      .select(`*, products(id,name,price,image_folder), carts!inner(user_id)`) 
      .eq('carts.user_id', userId);
    if (error) throw new Error(`Error fetching cart items: ${error.message}`);
    return data || [];
  }

  async addItem(userId: string, productId: string, quantity: number) {
    const cartId = await this.getUserCartId(userId);
    const { data: existing, error: checkError } = await supabase
      .from('cart_items')
      .select('*')
      .eq('cart_id', cartId)
      .eq('product_id', productId)
      .single();
    if (checkError && checkError.code !== 'PGRST116') throw new Error(`Error checking cart item: ${checkError.message}`);
    if (existing) {
      const { data, error } = await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + quantity })
        .eq('id', existing.id)
        .select()
        .single();
      if (error) throw new Error(`Error updating cart item: ${error.message}`);
      return data;
    } else {
      const { data, error } = await supabase
        .from('cart_items')
        .insert({ cart_id: cartId, product_id: productId, quantity })
        .select()
        .single();
      if (error) throw new Error(`Error inserting cart item: ${error.message}`);
      return data;
    }
  }

  async updateItemQuantity(userId: string, itemId: string, quantity: number) {
    const cartId = await this.getUserCartId(userId);
    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId)
      .eq('cart_id', cartId)
      .select();
    if (error) throw new Error(`Error updating cart item: ${error.message}`);
    if (!data || !data.length) return null;
    return data[0];
  }

  async removeItem(userId: string, itemId: string) {
    const cartId = await this.getUserCartId(userId);
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('cart_id', cartId);
    if (error) throw new Error(`Error deleting cart item: ${error.message}`);
  }

  async clear(userId: string) {
    const cartId = await this.getUserCartId(userId);
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cartId);
    if (error) throw new Error(`Error clearing cart: ${error.message}`);
  }
}

export const cartRepository = new CartRepository();