// Utility para crear order items de forma adaptativa
import { supabase } from '../config/supabase';
import { log } from '../config/logger';

export interface CartItem {
  product_id: string;
  quantity: number;
  products: {
    price: number;
    name: string;
    sku?: string;
  };
}

export interface OrderItemInput {
  order_id: string;
  product_id: string;
  quantity: number;
  price_at_time?: number;
  unit_price?: number;
  total_price?: number;
  product_name?: string;
  product_sku?: string;
}

/**
 * Crea order items adaptándose dinámicamente al esquema de la base de datos
 */
export async function createOrderItemsAdaptive(orderId: string, cartItems: CartItem[]): Promise<void> {
  try {
    // Primero, intentamos con el esquema que creemos correcto
    const basicOrderItems = cartItems.map(item => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      price_at_time: item.products.price
    }));

  log.debug('Attempt insert basic order_items schema');
    const { error: basicError } = await supabase
      .from('order_items')
      .insert(basicOrderItems);

    if (!basicError) {
  log.success('Order items inserted (basic schema)');
      return;
    }

  log.warn('Basic order_items schema failed', { error: basicError.message });

    // Si falla, intentamos con campos adicionales comunes
    const extendedOrderItems = cartItems.map(item => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      price_at_time: item.products.price,
      unit_price: item.products.price,
      total_price: item.quantity * item.products.price,
      product_name: item.products.name,
      product_sku: item.products.sku || `SKU-${item.product_id}`
    }));

  log.debug('Attempt insert extended order_items schema');
    const { error: extendedError } = await supabase
      .from('order_items')
      .insert(extendedOrderItems);

    if (!extendedError) {
  log.success('Order items inserted (extended schema)');
      return;
    }

  log.warn('Extended order_items schema failed', { error: extendedError.message });

    // Si aún falla, intentamos con solo los campos que no causan error
    const minimalOrderItems = cartItems.map(item => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.products.price // Basado en el error actual
    }));

  log.debug('Attempt insert minimal order_items schema');
    const { error: minimalError } = await supabase
      .from('order_items')
      .insert(minimalOrderItems);

    if (minimalError) {
      throw new Error(`Todos los intentos de inserción fallaron. Último error: ${minimalError.message}`);
    }

  log.success('Order items inserted (minimal schema)');

  } catch (error) {
  log.error('createOrderItemsAdaptive error', { error });
    throw error;
  }
}

/**
 * Detecta automáticamente qué campos requiere la tabla order_items
 */
export async function detectOrderItemsSchema(): Promise<string[]> {
  try {
    // Intentamos una inserción vacía para ver qué campos son requeridos
    const { error } = await supabase
      .from('order_items')
      .insert({});

    if (error && error.message.includes('null value in column')) {
      // Extraer nombres de columnas del mensaje de error
      const matches = error.message.match(/null value in column "(\w+)"/g);
      if (matches) {
        const requiredFields = matches.map(match => 
          match.match(/"(\w+)"/)?.[1]
        ).filter(Boolean);
  log.debug('Detected required order_items fields', { requiredFields });
        return requiredFields as string[];
      }
    }

    return [];
  } catch (error) {
  log.error('detectOrderItemsSchema error', { error });
    return [];
  }
}
