// Utility para crear order items de forma adaptativa
import { supabase } from '../config/supabase';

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

    console.log('Intentando inserción con esquema básico...');
    const { error: basicError } = await supabase
      .from('order_items')
      .insert(basicOrderItems);

    if (!basicError) {
      console.log('✅ Inserción exitosa con esquema básico');
      return;
    }

    console.log('❌ Error con esquema básico:', basicError.message);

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

    console.log('Intentando inserción con esquema extendido...');
    const { error: extendedError } = await supabase
      .from('order_items')
      .insert(extendedOrderItems);

    if (!extendedError) {
      console.log('✅ Inserción exitosa con esquema extendido');
      return;
    }

    console.log('❌ Error con esquema extendido:', extendedError.message);

    // Si aún falla, intentamos con solo los campos que no causan error
    const minimalOrderItems = cartItems.map(item => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.products.price // Basado en el error actual
    }));

    console.log('Intentando inserción con esquema mínimo + unit_price...');
    const { error: minimalError } = await supabase
      .from('order_items')
      .insert(minimalOrderItems);

    if (minimalError) {
      throw new Error(`Todos los intentos de inserción fallaron. Último error: ${minimalError.message}`);
    }

    console.log('✅ Inserción exitosa con esquema mínimo');

  } catch (error) {
    console.error('Error en createOrderItemsAdaptive:', error);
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
        console.log('Campos requeridos detectados:', requiredFields);
        return requiredFields as string[];
      }
    }

    return [];
  } catch (error) {
    console.error('Error detectando esquema:', error);
    return [];
  }
}
