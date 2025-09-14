import { Response } from 'express';

import { log } from '../../config/logger';
import { createPaymentPreference } from '../../config/mercadopago';
import { supabase } from '../../config/supabase';
import { AuthenticatedRequest } from '../../middleware';
import { createError } from '../../middleware/error.middleware';
import { ErrorCode } from '../../types/error-codes';
import { PaymentStatus, OrderStatus } from '../../types';
import { buildSingleResponse } from '../../types/domain';
import { PaymentDBRecord } from '../../types/payment-domain';

/**
 * Crear una preferencia de pago desde una orden
 * Este controlador maneja la creación de intents de pago para MercadoPago
 */
export const createPaymentPreferenceFromOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }
  const { order_id } = req.body;
  
  log.payment('Creando preferencia de pago con detección de esquema', { order_id });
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

  interface QueriedOrderItem { id: number; product_id: number; quantity: number; unit_price?: string | number | null; price_at_time?: string | number | null; products: { id: number; name: string; description?: string | null; price?: string | number | null; image_folder?: string | null } }
  interface QueriedOrder { id: number; user_id: number; total_amount: string | number; status: string; shipping_amount?: string | null; shipping_cost?: string | null; shipping_threshold?: string | null; order_items: QueriedOrderItem[] }
  let order: QueriedOrder | null = null;
    let successfulQuery: string | null = null;

    // Intentar cada esquema de consulta hasta que uno funcione
    for (const queryAttempt of queryAttempts) {
      try {
  log.debug('Probando query schema para orden', { attempt: queryAttempt.name, order_id });
        
        const { data: orderData, error: queryError } = await supabase
          .from('orders')
          .select(queryAttempt.select)
          .eq('id', order_id)
          .single();

        if (!queryError && orderData) {
          log.success('Query schema funcionó', { attempt: queryAttempt.name, order_id });
          order = orderData as unknown as QueriedOrder;
          successfulQuery = queryAttempt.name;
          break;
        } else if (queryError) {
          log.debug('Query schema falló', { attempt: queryAttempt.name, order_id, error: queryError.message });
        } else {
          log.debug('Query schema sin resultados', { attempt: queryAttempt.name, order_id });
        }
      } catch (error: any) {
  log.error('Error inesperado probando query schema', { attempt: queryAttempt.name, order_id, error });
      }
    }

    if (!order) {
      throw createError.notFound('Order not found', ErrorCode.ORDER_NOT_FOUND);
    }

    log.payment('Orden consultada para pago', {
      order_id: order.id,
      schema: successfulQuery,
      total_amount: order.total_amount,
      shipping_amount: order.shipping_amount || '0',
      shipping_cost: order.shipping_cost || '0',
      shipping_threshold: order.shipping_threshold || '0',
      items_count: order.order_items?.length || 0
    });
    // Verificar que la orden pertenece al usuario
    if (order.user_id !== req.user.id && !req.user.isAdmin) {
      throw createError.forbidden('You do not have permission to access this order', ErrorCode.INSUFFICIENT_PERMISSIONS);
    }

    // Verificar que la orden esté en estado pendiente
    if (order.status !== 'pending') {
      throw createError.badRequest('Order is not in pending state', ErrorCode.INVALID_ORDER_STATE);
    }    // ENFOQUE INDIVIDUAL - Cada producto por separado (como debe ser en MercadoPago)
  const items: Array<{ id: string; title: string; quantity: number; unit_price: number; picture_url?: string }> = [];
    
    // Agregar cada producto individualmente
  order.order_items.forEach((item) => {
      const product = item.products;
      
      // Determinar precio unitario del producto
      let unitPrice = 0;
      if (item.unit_price !== null && item.unit_price !== undefined) {
        unitPrice = parseFloat(String(item.unit_price));
      } else if (item.price_at_time !== null && item.price_at_time !== undefined) {
        unitPrice = parseFloat(String(item.price_at_time));
      } else if (product.price !== null && product.price !== undefined) {
        unitPrice = parseFloat(String(product.price));
      }
      if (unitPrice === 0) {
        throw createError.badRequest(`No valid price found for product ${product.id}`, ErrorCode.INVALID_FIELD_VALUES);
      }
      // Agregar el producto con su cantidad real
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

  log.payment('Construidos items individuales MercadoPago', { order_id: order.id, items_count: items.length });
    const preference = await createPaymentPreference(items, { 
      order_id: String(order.id),
      user_id: String(req.user.id)
    });

  log.payment('Preferencia MercadoPago creada', { order_id: order.id, preference_id: preference.id });

    // Guardar registro del pago en la base de datos
  log.payment('Guardando registro de pago', { order_id: order.id, preference_id: preference.id });
    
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
      log.error('Error guardando payment', { order_id: order.id, error: paymentError.message });
      throw createError.internal(`Error creating payment: ${paymentError.message}`);
    }
  const typedPayment = paymentData as PaymentDBRecord;
  log.success('Payment guardado', { payment_id: typedPayment.id, order_id: order.id });
    // Intentar actualizar la orden con el preference_id (opcional)
    try {
      const { error: updateError } = await supabase
        .from('orders')
        .update({ payment_preference_id: preference.id })
        .eq('id', order.id);

      if (updateError) {
  log.warn('No se pudo actualizar order con preference_id', { order_id: order.id, error: updateError.message });
        // No fallar aquí, es opcional
      } else {
        log.success('Orden actualizada con preference_id', { order_id: order.id });
      }
    } catch (error) {
      log.warn('Error inesperado actualizando orden con preference_id', { order_id: order.id, error });
      // No fallar aquí, es opcional
    }

    res.status(200).json(buildSingleResponse({
      preference_id: preference.id,
      init_point: preference.init_point,
      payment_id: typedPayment.id,
      amount: parseFloat(String(order.total_amount))
    }, 'Payment preference created successfully'));
};

// Exportamos el método principal directamente, sin alias

/**
 * Función para obtener el estado de un pago específico
 */
export const getPaymentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
          throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { order_id } = req.params;
  
    log.payment('Consultando estado de pago', { order_id });
    // Verificar que la orden pertenezca al usuario
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id')
      .eq('id', order_id)
      .single();

    if (orderError || !orderData) {
      throw createError.notFound('Order not found', ErrorCode.ORDER_NOT_FOUND);
    }

    const order = orderData;    // Verificar si el usuario tiene permiso para ver esta orden
    if (order.user_id !== req.user.id && !req.user.isAdmin) {
  throw createError.forbidden('You do not have permission to access this order', ErrorCode.INSUFFICIENT_PERMISSIONS);
    }// Obtener el pago asociado a esta orden
  const { data: paymentData } = await supabase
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
    log.success('Estado de pago obtenido', { order_id, payment_id: payment?.id, status: payment?.status });
    res.status(200).json(buildSingleResponse({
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
    }));
};

/**
 * Obtener todos los pagos del usuario autenticado
 */
export const getUserPayments = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
          throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const userId = req.user.id;
    
    log.payment('Listando pagos de usuario', { user_id: userId });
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
      log.error('Error listando pagos de usuario', { user_id: userId, error: paymentsError.message });
      throw createError.internal(`Error fetching payments: ${paymentsError.message}`);
    }
    log.success('Pagos de usuario obtenidos', { user_id: userId, count: paymentsData?.length || 0 });
    type JoinedPayment = { id: number; order_id: number; amount: string | number; status: string; provider: string; external_id?: string | null; payment_method?: string | null; created_at: string; updated_at?: string | null; orders: { status: string } | Array<{ status: string }> };
    const rawPayments = paymentsData as unknown as JoinedPayment[] | null;
    const mapped = rawPayments?.map(p => ({
      id: p.id,
      order_id: p.order_id,
      amount: parseFloat(String(p.amount)),
      status: p.status,
      provider: p.provider,
      external_id: p.external_id,
      payment_method: p.payment_method,
      created_at: p.created_at,
      updated_at: p.updated_at,
      order_status: Array.isArray(p.orders) ? p.orders[0]?.status : p.orders.status
    })) || [];
    res.status(200).json(buildSingleResponse({ payments: mapped }));
};

/**
 * Solicitar un reembolso de pago
 */
export const refundPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
          throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { payment_id } = req.params;
  
    log.payment('Solicitud de reembolso iniciada', { payment_id });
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
      log.warn('Pago no encontrado para reembolso', { payment_id });
      throw createError.notFound('Payment not found', ErrorCode.PAYMENT_NOT_FOUND);
    }

    const payment = paymentData;    // Verificar que el pago pertenece a una orden del usuario
    if (payment.orders[0]?.user_id !== req.user.id && !req.user.isAdmin) {
      log.warn('Usuario sin permiso para reembolsar pago', { payment_id, user_id: req.user.id });
      throw createError.forbidden('You do not have permission to refund this payment', ErrorCode.INSUFFICIENT_PERMISSIONS);
    }

    // Verificar que el pago puede ser reembolsado
    if (payment.status !== PaymentStatus.COMPLETED) {
      log.warn('Estado de pago no permite reembolso', { payment_id, status: payment.status });
      throw createError.badRequest('Payment cannot be refunded', ErrorCode.INVALID_PAYMENT_STATE);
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
        log.error('Error actualizando pago a reembolsado', { payment_id, error: updatePaymentError.message });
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
        log.warn('No se pudo actualizar estado de orden al reembolsar', { payment_id, order_id: payment.order_id, error: updateOrderError.message });
      } else {
        log.order('Orden cancelada por reembolso', { order_id: payment.order_id, payment_id });
      }

      log.success('Pago reembolsado', { payment_id, order_id: payment.order_id });
      res.status(200).json(buildSingleResponse({ payment_id: parseInt(payment_id) }, 'Payment refunded successfully'));
    } else {
  log.warn('Proveedor de pago no soportado para reembolso', { payment_id, provider: payment.provider });
  throw createError.badRequest('Unsupported payment provider', ErrorCode.UNSUPPORTED_PROVIDER);
    }
};
