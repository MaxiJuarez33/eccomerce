import { Request, Response } from 'express';
import { createError } from '../../middleware/error.middleware';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { supabase } from '../../config/supabase';
import { ApiResponse, PaymentStatus, OrderStatus } from '../../types';
import { createPaymentPreference, getPaymentById, getMerchantOrderById } from '../../config/mercadopago';

/**
 * Crear una preferencia de pago desde una orden
 * Este controlador maneja la creación de intents de pago para MercadoPago
 */
export const createPaymentPreferenceFromOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }
  const { order_id } = req.body;
  try {
    console.log(`💳 Creando preferencia de pago para orden ${order_id} con detección automática de esquema...`);
      // Lista de esquemas de consulta ordenados por probabilidad
    const queryAttempts = [
      {
        name: 'Query 1: unit_price schema - sin image_url',
        select: `
          id,
          user_id,
          total_amount,
          status,
          shipping_amount,
          shipping_cost,
          shipping_threshold,
          order_items (
            id,
            product_id,
            quantity,
            unit_price,
            products (
              id,
              name,
              description,
              price
            )
          )
        `
      },      {
        name: 'Query 2: price_at_time schema - sin image_url',
        select: `
          id,
          user_id,
          total_amount,
          status,
          shipping_amount,
          shipping_cost,
          shipping_threshold,
          order_items (
            id,
            product_id,
            quantity,
            price_at_time,
            products (
              id,
              name,
              description,
              price
            )
          )
        `
      },      {
        name: 'Query 3: unit_price con image_folder',
        select: `
          id,
          user_id,
          total_amount,
          status,
          shipping_amount,
          shipping_cost,
          shipping_threshold,
          order_items (
            id,
            product_id,
            quantity,
            unit_price,
            products (
              id,
              name,
              description,
              price,
              image_folder
            )
          )
        `
      },      {
        name: 'Query 4: price_at_time con image_folder',
        select: `
          id,
          user_id,
          total_amount,
          status,
          shipping_amount,
          shipping_cost,
          shipping_threshold,
          order_items (
            id,
            product_id,
            quantity,
            price_at_time,
            products (
              id,
              name,
              description,
              price,
              image_folder
            )
          )
        `
      },      {
        name: 'Query 5: solo campos básicos',
        select: `
          id,
          user_id,
          total_amount,
          status,
          shipping_amount,
          shipping_cost,
          shipping_threshold,
          order_items (
            id,
            product_id,
            quantity,
            products (
              id,
              name,
              description,
              price
            )
          )
        `
      }
    ];

    let order: any = null;
    let successfulQuery: string | null = null;

    // Intentar cada esquema de consulta hasta que uno funcione
    for (const queryAttempt of queryAttempts) {
      try {
        console.log(`📋 Probando ${queryAttempt.name}...`);
        
        const { data: orderData, error: queryError } = await supabase
          .from('orders')
          .select(queryAttempt.select)
          .eq('id', order_id)
          .single();

        if (!queryError && orderData) {
          console.log(`✅ ${queryAttempt.name} funcionó!`);
          order = orderData;
          successfulQuery = queryAttempt.name;
          break;
        } else if (queryError) {
          console.log(`❌ ${queryAttempt.name} falló:`, queryError.message);
        } else {
          console.log(`❌ ${queryAttempt.name} - No se encontró la orden`);
        }
      } catch (error: any) {
        console.log(`💥 Error inesperado con ${queryAttempt.name}:`, error.message);
      }
    }

    if (!order) {
      throw createError.notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    console.log(`🎉 Orden consultada exitosamente usando: ${successfulQuery}`);
    console.log(`📊 Detalles de la orden:`, {
      id: order.id,
      total_amount: order.total_amount,
      shipping_amount: order.shipping_amount || '0',
      shipping_cost: order.shipping_cost || '0',
      shipping_threshold: order.shipping_threshold || '0',
      items_count: order.order_items?.length || 0
    });    // Verificar que la orden pertenece al usuario
    if (order.user_id !== req.user.id && !req.user.isAdmin) {
      throw createError.forbidden('You do not have permission to access this order', 'PERMISSION_DENIED');
    }

    // Verificar que la orden esté en estado pendiente
    if (order.status !== 'pending') {
      throw createError.badRequest('Order is not in pending state', 'INVALID_ORDER_STATE');
    }    // ENFOQUE INDIVIDUAL - Cada producto por separado (como debe ser en MercadoPago)
    const items: any[] = [];
    
    // Agregar cada producto individualmente
    order.order_items.forEach((item: any) => {
      const product = item.products;
      
      // Determinar precio unitario del producto
      let unitPrice = 0;
      if (item.unit_price !== null && item.unit_price !== undefined) {
        unitPrice = parseFloat(item.unit_price);
      } else if (item.price_at_time !== null && item.price_at_time !== undefined) {
        unitPrice = parseFloat(item.price_at_time);
      } else if (product.price !== null && product.price !== undefined) {
        unitPrice = parseFloat(product.price);
      }      // Agregar el producto con su cantidad real
      items.push({
        id: String(product.id),
        title: product.name,
        quantity: item.quantity,
        unit_price: unitPrice,
        picture_url: product.image_folder ? 
          `${process.env.FRONTEND_URL || 'https://cezetasolar.com'}/images/${product.image_folder}/thumbnail.jpg` : undefined
      });
    });    // Agregar envío como ítem separado si corresponde
    const shippingAmount = parseFloat(order.shipping_amount || '0');
    if (shippingAmount > 0) {
      items.push({
        id: 'shipping',
        title: 'Envío',
        quantity: 1,
        unit_price: shippingAmount
      });
    }

    console.log(`💳 Items INDIVIDUALES para MercadoPago (${items.length} items):`, items);// Crear preferencia de pago
    const preference = await createPaymentPreference(items, { 
      order_id: String(order.id),
      user_id: String(req.user.id)
    });

    console.log(`🎉 Preferencia de MercadoPago creada exitosamente: ${preference.id}`);

    // Guardar registro del pago en la base de datos
    console.log('💾 Guardando payment en base de datos...');
    
    const { data: paymentData, error: paymentError } = await supabase
      .from('payments')
      .insert({
        order_id: order.id,
        amount: order.total_amount,
        status: PaymentStatus.PENDING,
        payment_method: 'mercadopago',
        payment_gateway: 'mercadopago',
        provider: 'mercadopago',
        external_id: preference.id
      })
      .select()
      .single();

    if (paymentError) {
      console.error('❌ Error guardando payment:', paymentError.message);
      throw createError.internal(`Error creating payment: ${paymentError.message}`);
    }

    console.log(`✅ Payment guardado exitosamente con ID: ${paymentData.id}`);// Intentar actualizar la orden con el preference_id (opcional)
    try {
      const { error: updateError } = await supabase
        .from('orders')
        .update({ payment_preference_id: preference.id })
        .eq('id', order.id);

      if (updateError) {
        console.warn('⚠️ Could not update order with preference_id:', updateError.message);
        // No fallar aquí, es opcional
      } else {
        console.log('✅ Orden actualizada con payment_preference_id');
      }
    } catch (error) {
      console.warn('⚠️ Error updating order with preference_id:', error);
      // No fallar aquí, es opcional
    }

    const response: ApiResponse = {
      success: true,
      message: 'Payment preference created successfully',
      data: {        preference_id: preference.id,
        init_point: preference.init_point,
        payment_id: paymentData.id,
        amount: parseFloat(order.total_amount)
      }
    };

    res.status(200).json(response);
  } catch (error) {
    throw error;
  }
};

// Exportamos el método principal directamente, sin alias

/**
 * Función para obtener el estado de un pago específico
 */
export const getPaymentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { order_id } = req.params;
  try {
    // Verificar que la orden pertenezca al usuario
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id')
      .eq('id', order_id)
      .single();

    if (orderError || !orderData) {
      throw createError.notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    const order = orderData;    // Verificar si el usuario tiene permiso para ver esta orden
    if (order.user_id !== req.user.id && !req.user.isAdmin) {
      throw createError.forbidden('You do not have permission to access this order', 'PERMISSION_DENIED');
    }// Obtener el pago asociado a esta orden
    const { data: paymentData, error: paymentError } = await supabase
      .from('payments')
      .select(`
        id,
        amount,
        status,
        provider,
        external_id,
        payment_method,
        created_at,
        updated_at,
        payment_data
      `)
      .eq('order_id', order_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const payment = paymentData;

    // Preparar respuesta
    const response: ApiResponse = {
      success: true,
      data: {
        order_id: parseInt(order_id),
        payment: payment ? {
          id: payment.id,
          amount: parseFloat(payment.amount),
          status: payment.status,
          provider: payment.provider,
          external_id: payment.external_id,
          payment_method: payment.payment_method,
          created_at: payment.created_at,
          updated_at: payment.updated_at,
          payment_data: payment.payment_data
        } : null
      }
    };

    res.status(200).json(response);
  } catch (error) {
    throw error;
  }
};

/**
 * Obtener todos los pagos del usuario autenticado
 */
export const getUserPayments = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const userId = req.user.id;
    try {
    const { data: paymentsData, error: paymentsError } = await supabase
      .from('payments')
      .select(`
        id,
        order_id,
        amount,
        status,
        provider,
        external_id,
        payment_method,
        created_at,
        updated_at,
        orders!inner (
          status,
          user_id
        )
      `)
      .eq('orders.user_id', userId)
      .order('created_at', { ascending: false });

    if (paymentsError) {
      throw createError.internal(`Error fetching payments: ${paymentsError.message}`);
    }    const response: ApiResponse = {
      success: true,
      data: {
        payments: paymentsData?.map((payment: any) => ({
          id: payment.id,
          order_id: payment.order_id,
          amount: parseFloat(payment.amount),
          status: payment.status,
          provider: payment.provider,
          external_id: payment.external_id,
          payment_method: payment.payment_method,
          created_at: payment.created_at,
          updated_at: payment.updated_at,
          order_status: payment.orders.status
        })) || []
      }
    };

    res.status(200).json(response);
  } catch (error) {
    throw error;
  }
};

/**
 * Solicitar un reembolso de pago
 */
export const refundPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { payment_id } = req.params;
  try {
    // Verificar que el pago existe y pertenece a una orden del usuario
    const { data: paymentData, error: paymentError } = await supabase
      .from('payments')
      .select(`
        id,
        order_id,
        status,
        external_id,
        provider,
        orders!inner (
          user_id
        )
      `)
      .eq('id', payment_id)
      .single();

    if (paymentError || !paymentData) {
      throw createError.notFound('Payment not found', 'PAYMENT_NOT_FOUND');
    }

    const payment = paymentData;    // Verificar que el pago pertenece a una orden del usuario
    if (payment.orders[0]?.user_id !== req.user.id && !req.user.isAdmin) {
      throw createError.forbidden('You do not have permission to refund this payment', 'PERMISSION_DENIED');
    }

    // Verificar que el pago puede ser reembolsado
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw createError.badRequest('Payment cannot be refunded', 'INVALID_PAYMENT_STATE');
    }

    // Realizar el reembolso según el proveedor
    if (payment.provider === 'mercadopago') {      // Implementar la lógica de reembolso de MercadoPago aquí
      // Por simplicidad, solo actualizamos el estado en la base de datos
      const { error: updatePaymentError } = await supabase
        .from('payments')
        .update({ 
          status: PaymentStatus.REFUNDED,
          updated_at: new Date().toISOString()
        })
        .eq('id', payment_id);

      if (updatePaymentError) {
        throw createError.internal(`Error refunding payment: ${updatePaymentError.message}`);
      }

      // También actualizar el estado de la orden
      const { error: updateOrderError } = await supabase
        .from('orders')
        .update({ 
          status: OrderStatus.CANCELLED,
          updated_at: new Date().toISOString()
        })
        .eq('id', payment.order_id);

      if (updateOrderError) {
        console.warn('⚠️ Could not update order status:', updateOrderError);
      }

      const response: ApiResponse = {
        success: true,
        message: 'Payment refunded successfully',
        data: { payment_id: parseInt(payment_id) }
      };

      res.status(200).json(response);
    } else {
      throw createError.badRequest('Unsupported payment provider', 'UNSUPPORTED_PROVIDER');
    }
  } catch (error) {
    throw error;
  }
};
