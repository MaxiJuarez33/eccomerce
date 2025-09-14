import { Response } from 'express';

import { log } from '../config/logger';
import { supabase } from '../config/supabase';
import { 
  isValidStatusTransition,
  FullOrderUpdateDto,
  CancelOrderDto,
  CancelOrderResponse
} from '../dto/order.admin.dto';
import { AuthenticatedRequest } from '../middleware';
import { createError } from '../middleware/error.middleware';
import { getOrderEmailService, OrderEmailService } from '../services/email';
import { OrderStatus } from '../types';
import { buildPaginatedResponse, buildSingleResponse, OrderBase } from '../types/domain';
import { ErrorCode } from '../types/error-codes';

/**
 * Controlador para gestión administrativa de órdenes
 * Permite a los administradores ver y gestionar todas las órdenes del sistema
 */

export const getAllOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', ErrorCode.ADMIN_REQUIRED);
  }
  try {
    log.order('Admin listando todas las órdenes');
    
    // Handle query parameters
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const status = req.query.status as string;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const userEmail = req.query.userEmail as string;
    const minAmount = req.query.minAmount ? parseFloat(req.query.minAmount as string) : undefined;
    const maxAmount = req.query.maxAmount ? parseFloat(req.query.maxAmount as string) : undefined;
    const paymentMethod = req.query.paymentMethod as string;
    const sortBy = req.query.sortBy as string || 'created_at';
    const sortOrder = req.query.sortOrder as 'asc' | 'desc' || 'desc';
    
    const offset = (page - 1) * limit;

    // Build base query
    let query = supabase
      .from('orders')
      .select(`
        *,
        users!inner (
          id,
          email,
          first_name,
          last_name
        ),
        shipping_address:addresses!shipping_address_id(
          address_line1,
          city,
          state,
          postal_code
        ),
        billing_address:addresses!billing_address_id(
          address_line1,
          city,
          state,
          postal_code
        ),
        order_items (
          id,
          product_id,
          quantity,
          price_at_time,
          products (
            id,
            name,
            image_folder
          )
        ),
        payments (
          id,
          amount,
          status,
          payment_method,
          created_at
        )
      `);

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }

    if (startDate) {
      query = query.gte('created_at', startDate);
    }

    if (endDate) {
      query = query.lte('created_at', endDate);
    }    if (userEmail) {
      query = query.ilike('users.email', `%${userEmail}%`);
    }

    if (minAmount !== undefined) {
      query = query.gte('total_amount', minAmount);
    }

    if (maxAmount !== undefined) {
      query = query.lte('total_amount', maxAmount);
    }

    if (paymentMethod) {
      query = query.eq('payments.payment_method', paymentMethod);
    }

    // Apply pagination and ordering
    const ascending = sortOrder === 'asc';
    const { data: orders, error } = await query
      .range(offset, offset + limit - 1)
      .order(sortBy, { ascending });

    if (error) {
      log.error('Error obteniendo órdenes', { error: error.message });
      throw createError.internal(`Database error: ${error.message}`);
    }

    // Get total count for pagination
    let countQuery = supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });

    // Apply same filters to count query
    if (status) {
      countQuery = countQuery.eq('status', status);
    }
    if (startDate) {
      countQuery = countQuery.gte('created_at', startDate);
    }
    if (endDate) {
      countQuery = countQuery.lte('created_at', endDate);
    }

    const { count: totalCount, error: countError } = await countQuery;

    if (countError) {
      log.warn('No se pudo obtener total de órdenes', { error: countError.message });
    }
    log.success('Órdenes recuperadas para admin', { count: orders?.length || 0 });
    
    const base = buildPaginatedResponse<OrderBase>({ data: (orders || []) as OrderBase[], total: totalCount || 0, page, limit });
    // Preserve admin-only filter echo
    (base.meta as any).filters = {
      status,
      startDate,
      endDate,
      userEmail,
      minAmount: minAmount?.toString(),
      maxAmount: maxAmount?.toString(),
      paymentMethod,
      sortBy,
      sortOrder
    };
    res.status(200).json(base);
  } catch (error) {
    log.error('Error en getAllOrders', error as any);
    throw error;
  }
};

export const getOrderByIdAdmin = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', ErrorCode.ADMIN_REQUIRED);
  }

  const { id } = req.params;

  try {
    log.order('Admin obteniendo orden', { order_id: id });

    // Get order with full details (no user restriction for admin)
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        users!inner (
          id,
          email,
          first_name,
          last_name,
          phone
        ),
        shipping_address:addresses!shipping_address_id(*),
        billing_address:addresses!billing_address_id(*),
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
            image_folder,
            sku
          )
        ),
        payments (
          id,
          amount,
          status,
          payment_method,
          provider,
          external_id,
          created_at,
          updated_at
        )
      `)
      .eq('id', id)
      .single();

    if (error || !order) {
      throw createError.notFound('Order not found');
    }

  log.success('Orden recuperada por admin', { order_id: id });

    res.status(200).json(buildSingleResponse<OrderBase>(order as OrderBase));
  } catch (error) {
    log.error('Error en getOrderByIdAdmin', { order_id: id, error });
    throw error;
  }
};

export const updateOrderStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', ErrorCode.ADMIN_REQUIRED);
  }

  const { id } = req.params;
  const { status, notes } = req.body;

  try {
    log.order('Admin actualizando estado de orden', { order_id: id, new_status: status });

    // Validate status
    const validStatuses = Object.values(OrderStatus);
    if (!validStatuses.includes(status)) {
      throw createError.badRequest(`Invalid status. Valid statuses: ${validStatuses.join(', ')}`);
    }

    // Get current order to validate transition
    const { data: currentOrder, error: fetchError } = await supabase
      .from('orders')
      .select('id, status, user_id')
      .eq('id', id)
      .single();

    if (fetchError || !currentOrder) {
      throw createError.notFound('Order not found');
    }

    // Validate status transition (basic validation)
    const invalidTransitions = [
      { from: OrderStatus.DELIVERED, to: [OrderStatus.PENDING, OrderStatus.PROCESSING, OrderStatus.SHIPPED] },
      { from: OrderStatus.CANCELLED, to: [OrderStatus.PENDING, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] },
    ];

    for (const rule of invalidTransitions) {
      if (currentOrder.status === rule.from && rule.to.includes(status)) {
        throw createError.badRequest(`Cannot change status from ${rule.from} to ${status}`);
      }
    }

    // Update order status
    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    };

    if (notes) {
      updateData.admin_notes = notes;
    }

    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        users!inner (
          id,
          email,
          first_name,
          last_name
        )
      `)
      .single();

    if (updateError) {
      log.error('Error actualizando estado de orden', { order_id: id, error: updateError.message });
      throw createError.internal(`Error updating order: ${updateError.message}`);
    }

  log.success('Estado de orden actualizado', { order_id: id, status, admin: req.user.email });

    res.status(200).json(buildSingleResponse<OrderBase>(updatedOrder as OrderBase, `Order status updated to ${status}`));
  } catch (error) {
    log.error('Error en updateOrderStatus', { order_id: id, error });
    throw error;
  }
};

export const getOrderStatistics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', ErrorCode.ADMIN_REQUIRED);
  }

  try {
    log.order('Admin obteniendo estadísticas de órdenes');

    // Get orders by status count
    const { data: statusCounts, error: statusError } = await supabase
      .from('orders')
      .select('status')
      .then(result => {
        if (result.error) {
          throw result.error;
        }
        
        const counts = result.data.reduce((acc, order) => {
          acc[order.status] = (acc[order.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        return { data: counts, error: null };
      });    if (statusError) {
      throw createError.internal(`Error getting status counts: ${String(statusError)}`);
    }

    // Get today's orders
    const today = new Date().toISOString().split('T')[0];
    const { count: todayOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${today}T00:00:00Z`)
      .lte('created_at', `${today}T23:59:59Z`);

    // Get total sales today
    const { data: todaySales } = await supabase
      .from('orders')
      .select('total_amount')
      .gte('created_at', `${today}T00:00:00Z`)
      .lte('created_at', `${today}T23:59:59Z`);

    const totalSalesToday = todaySales?.reduce((sum, order) => sum + parseFloat(order.total_amount || '0'), 0) || 0;    // Get pending orders count
    const { count: pendingOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', OrderStatus.PENDING);

    // Get average order value
    const { data: allOrders } = await supabase
      .from('orders')
      .select('total_amount')
      .not('status', 'eq', 'cancelled');

    const averageOrderValue = allOrders && allOrders.length > 0 
      ? allOrders.reduce((sum, order) => sum + parseFloat(order.total_amount || '0'), 0) / allOrders.length
      : 0;

    // Get top products (basic)
    const { data: topProducts } = await supabase
      .from('order_items')
      .select(`
        product_id,
        quantity,
        products!inner(
          id,
          name,
          image_folder
        )
      `)
      .then(result => {
        if (result.error) return { data: null, error: result.error };
        
        // Group by product and sum quantities
        const productSales = result.data.reduce((acc, item) => {
          const productId = item.product_id;
          if (!acc[productId]) {
            acc[productId] = {
              product: item.products,
              totalQuantity: 0
            };
          }
          acc[productId].totalQuantity += item.quantity;
          return acc;
        }, {} as Record<number, any>);

        // Convert to array and sort by quantity
        const sortedProducts = Object.values(productSales)
          .sort((a: any, b: any) => b.totalQuantity - a.totalQuantity)
          .slice(0, 5); // Top 5 products

        return { data: sortedProducts, error: null };
      });

  log.success('Estadísticas de órdenes obtenidas');

    res.status(200).json(buildSingleResponse<any>({
      ordersByStatus: statusCounts || {},
      todayStats: {
        ordersCount: todayOrders || 0,
        totalSales: totalSalesToday,
        pendingOrders: pendingOrders || 0
      },
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      topProducts: topProducts || [],
      generatedAt: new Date().toISOString()
    }));
  } catch (error) {
    log.error('Error en getOrderStatistics', error as any);
    throw error;
  }
};

/**
 * Gestión completa de una orden - Actualizar múltiples campos
 */
export const updateOrderComplete = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const updateData = req.body as FullOrderUpdateDto;

  log.order('Actualizando orden completa', { order_id: id, fields: Object.keys(updateData) });

    // Verificar que la orden existe
    const { data: existingOrder, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError) {
      log.error('Error obteniendo orden para update completo', { order_id: id, error: fetchError.message });
      throw createError.notFound(`Order with ID ${id} not found`);
    }

    // Validar transición de estado si se está cambiando
    if (updateData.status && existingOrder.status !== updateData.status) {
      if (!isValidStatusTransition(existingOrder.status, updateData.status)) {
        throw createError.badRequest(
          `Invalid status transition from ${existingOrder.status} to ${updateData.status}`,
          ErrorCode.INVALID_STATUS_TRANSITION
        );
      }
    }

    // Preparar datos de actualización
    const updateFields: any = {
      ...updateData,
      updated_at: new Date().toISOString()
    };

    // Si se cambia el estado, agregar timestamp específico
    if (updateData.status) {
      switch (updateData.status) {
        case 'confirmed':
          updateFields.confirmed_at = new Date().toISOString();
          break;
        case 'shipped':
          updateFields.shipped_at = new Date().toISOString();
          break;
        case 'delivered':
          updateFields.delivered_at = new Date().toISOString();
          break;
        case 'cancelled':
          updateFields.cancelled_at = new Date().toISOString();
          if (updateData.reason) {
            updateFields.cancellation_reason = updateData.reason;
          }
          break;
      }
    }

    // Actualizar la orden
    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update(updateFields)
      .eq('id', id)
      .select('*')
      .single();

    if (updateError) {
      log.error('Error actualizando orden completa', { order_id: id, error: updateError.message });
      throw createError.internal('Failed to update order');
    }

  log.success('Orden actualizada completamente', { order_id: updatedOrder.id });

    res.status(200).json(buildSingleResponse<OrderBase>(updatedOrder as OrderBase, 'Order updated successfully'));
  } catch (error) {
    log.error('Error en updateOrderComplete', { order_id: id, error });
    throw error;
  }
};

/**
 * Cancelar una orden con mensaje personalizado al cliente
 */
export const cancelOrderWithMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const { reason, customer_message, send_notification = true, process_refund = false } = req.body as CancelOrderDto;

  log.order('Cancelando orden', { order_id: id, reason });    // Verificar que la orden existe y no está ya cancelada
    const { data: existingOrder, error: fetchError } = await supabase
      .from('orders')
      .select(`
        *,
        users!inner(id, email, first_name, last_name),
        shipping_address:addresses!shipping_address_id(
          address_line1,
          city,
          state
        ),
        billing_address:addresses!billing_address_id(
          address_line1,
          city,
          state
        )
      `)
      .eq('id', id)
      .single();

    if (fetchError) {
      log.error('Error obteniendo orden para cancelación', { order_id: id, error: fetchError.message });
      throw createError.notFound(`Order with ID ${id} not found`);
    }

    if (existingOrder.status === 'cancelled') {
      throw createError.badRequest('Order is already cancelled', ErrorCode.ORDER_ALREADY_CANCELLED);
    }

    if (existingOrder.status === 'delivered') {
      throw createError.badRequest('Cannot cancel a delivered order', ErrorCode.CANNOT_CANCEL_DELIVERED);
    }

    // Actualizar la orden a cancelada
    const { data: cancelledOrder, error: updateError } = await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        cancellation_reason: reason,
        customer_message: customer_message || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('*')
      .single();

    if (updateError) {
      log.error('Error cancelando orden', { order_id: id, error: updateError.message });
      throw createError.internal('Failed to cancel order');
    }    // Preparar respuesta
    const notifications = {
      email_sent: false,
      refund_processed: false
    };

    // Implementar envío de email de notificación
    if (send_notification) {
      try {
        const orderEmailService = getOrderEmailService();
        
        // Construir datos para el email
        const orderEmailData = OrderEmailService.buildOrderEmailData(
          existingOrder,
          reason,
          customer_message
        );

        // Enviar email de cancelación
        const emailResult = await orderEmailService.sendOrderCancellationEmail(
          existingOrder.users.email,
          orderEmailData
        );

        notifications.email_sent = emailResult.success;

        if (emailResult.success) {
          log.email('Email de cancelación enviado', { to: existingOrder.users.email, order_id: id });
        } else {
          log.error('Fallo envío email de cancelación', { order_id: id, error: emailResult.error });
        }

      } catch (emailError) {
        log.error('Error enviando email de cancelación', { order_id: id, error: (emailError as any)?.message });
        // No fallar la cancelación por errores de email
      }
    }

    // TODO: Implementar procesamiento de reembolso
    if (process_refund) {
      log.payment('Refund pendiente de implementar', { order_id: id, amount: existingOrder.total_amount });
      // notifications.refund_processed = true; // Cuando se implemente el servicio de pagos
    }

  log.success('Orden cancelada', { order_id: cancelledOrder.id });

    const cancelResponse: CancelOrderResponse = {
      success: true,
      message: 'Order cancelled successfully',
      order: {
        id: cancelledOrder.id,
        status: cancelledOrder.status,
        cancelled_at: cancelledOrder.cancelled_at,
        cancellation_reason: cancelledOrder.cancellation_reason
      },
      notifications
    };
    res.status(200).json(cancelResponse);
  } catch (error) {
    log.error('Error en cancelOrderWithMessage', { order_id: id, error });
    throw error;
  }
};

/**
 * Actualizar información de shipping de una orden
 */
export const updateOrderShipping = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', ErrorCode.ADMIN_REQUIRED);
  }

  const { id } = req.params;
  const { shipping_threshold, shipping_amount } = req.body;

  try {
    log.order('Actualizando shipping de orden', { order_id: id });

    // Verificar que la orden existe
    const { data: existingOrder, error: fetchError } = await supabase
      .from('orders')
      .select('id, status, total_amount')
      .eq('id', id)
      .single();

    if (fetchError || !existingOrder) {
      throw createError.notFound('Order not found');
    }

    // Preparar datos de actualización
    const updateData: any = {
      updated_at: new Date().toISOString()
    };

    if (shipping_threshold !== undefined) {
      updateData.shipping_threshold = shipping_threshold;
    }    if (shipping_amount !== undefined) {
      updateData.shipping_amount = shipping_amount;
    }

    // Actualizar la orden
    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        users (
          email,
          first_name,
          last_name
        ),
        shipping_address:addresses!shipping_address_id(
          address_line1,
          city,
          state
        )
      `)
      .single();

    if (updateError) {
      throw createError.internal(`Error updating order shipping: ${updateError.message}`);
    }

  log.success('Shipping de orden actualizado', { order_id: updatedOrder.id });

    res.status(200).json(buildSingleResponse<OrderBase>(updatedOrder as OrderBase, 'Order shipping updated successfully'));
  } catch (error) {
    log.error('Error en updateOrderShipping', { order_id: id, error });
    throw error;
  }
};
