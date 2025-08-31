import { Response } from 'express';
import { createError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { supabase } from '../config/supabase';
import { ApiResponse, OrderStatus } from '../types';
import { getOrderEmailService, OrderEmailService } from '../services/email';
import { 
  GetAllOrdersQueryDto, 
  UpdateOrderStatusDto, 
  OrderSearchDto,
  OrderStatsQueryDto,
  OrderListResponse,
  OrderStatsResponse,
  OrderSearchResponse,
  ORDER_STATUSES,
  OrderStatusType,
  isValidStatusTransition,
  FullOrderUpdateDto,
  CancelOrderDto,
  CancelOrderResponse
} from '../dto/order.admin.dto';

/**
 * Controlador para gestión administrativa de órdenes
 * Permite a los administradores ver y gestionar todas las órdenes del sistema
 */

export const getAllOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', 'ADMIN_REQUIRED');
  }
  try {
    console.log('🔧 Admin getting all orders');
    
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
      console.error('❌ Error fetching orders:', error);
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
      console.warn('⚠️ Could not get total count:', countError);
    }    console.log(`✅ Retrieved ${orders?.length || 0} orders for admin`);
    
    const response: OrderListResponse = {
      data: orders || [],
      meta: {
        total: totalCount || 0,
        page: page,
        limit: limit,
        pages: Math.ceil((totalCount || 0) / limit),
        filters: {
          status,
          startDate,
          endDate,
          userEmail,
          minAmount: minAmount?.toString(),
          maxAmount: maxAmount?.toString(),
          paymentMethod,
          sortBy,
          sortOrder
        }
      }
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in getAllOrders:', error);
    throw error;
  }
};

export const getOrderByIdAdmin = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', 'ADMIN_REQUIRED');
  }

  const { id } = req.params;

  try {
    console.log(`🔧 Admin getting order ${id}`);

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

    console.log(`✅ Admin retrieved order ${id} successfully`);

    const response: ApiResponse = {
      success: true,
      data: order
    };

    res.status(200).json(response);
  } catch (error) {
    console.error(`❌ Error in getOrderByIdAdmin for order ${id}:`, error);
    throw error;
  }
};

export const updateOrderStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', 'ADMIN_REQUIRED');
  }

  const { id } = req.params;
  const { status, notes } = req.body;

  try {
    console.log(`🔧 Admin updating order ${id} status to ${status}`);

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
      console.error('❌ Error updating order status:', updateError);
      throw createError.internal(`Error updating order: ${updateError.message}`);
    }

    console.log(`✅ Order ${id} status updated to ${status} by admin ${req.user.email}`);

    const response: ApiResponse = {
      success: true,
      data: updatedOrder,
      message: `Order status updated to ${status}`
    };

    res.status(200).json(response);
  } catch (error) {
    console.error(`❌ Error in updateOrderStatus for order ${id}:`, error);
    throw error;
  }
};

export const getOrderStatistics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', 'ADMIN_REQUIRED');
  }

  try {
    console.log('🔧 Admin getting order statistics');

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
    const { count: todayOrders, error: todayError } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${today}T00:00:00Z`)
      .lte('created_at', `${today}T23:59:59Z`);

    // Get total sales today
    const { data: todaySales, error: salesError } = await supabase
      .from('orders')
      .select('total_amount')
      .gte('created_at', `${today}T00:00:00Z`)
      .lte('created_at', `${today}T23:59:59Z`);

    const totalSalesToday = todaySales?.reduce((sum, order) => sum + parseFloat(order.total_amount || '0'), 0) || 0;    // Get pending orders count
    const { count: pendingOrders, error: pendingError } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', OrderStatus.PENDING);

    // Get average order value
    const { data: allOrders, error: avgError } = await supabase
      .from('orders')
      .select('total_amount')
      .not('status', 'eq', 'cancelled');

    const averageOrderValue = allOrders && allOrders.length > 0 
      ? allOrders.reduce((sum, order) => sum + parseFloat(order.total_amount || '0'), 0) / allOrders.length
      : 0;

    // Get top products (basic)
    const { data: topProducts, error: topProductsError } = await supabase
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

    console.log('✅ Order statistics retrieved successfully');

    const response: ApiResponse = {
      success: true,
      data: {
        ordersByStatus: statusCounts || {},
        todayStats: {
          ordersCount: todayOrders || 0,
          totalSales: totalSalesToday,
          pendingOrders: pendingOrders || 0
        },
        averageOrderValue: Math.round(averageOrderValue * 100) / 100, // Round to 2 decimals
        topProducts: topProducts || [],
        generatedAt: new Date().toISOString()
      }
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in getOrderStatistics:', error);
    throw error;
  }
};

/**
 * Gestión completa de una orden - Actualizar múltiples campos
 */
export const updateOrderComplete = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body as FullOrderUpdateDto;

    console.log(`🔧 Updating complete order ${id} with data:`, updateData);

    // Verificar que la orden existe
    const { data: existingOrder, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError) {
      console.error('❌ Error fetching order:', fetchError);
      throw createError.notFound(`Order with ID ${id} not found`);
    }

    // Validar transición de estado si se está cambiando
    if (updateData.status && existingOrder.status !== updateData.status) {
      if (!isValidStatusTransition(existingOrder.status, updateData.status)) {
        throw createError.badRequest(
          `Invalid status transition from ${existingOrder.status} to ${updateData.status}`,
          'INVALID_STATUS_TRANSITION'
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
      console.error('❌ Error updating order:', updateError);
      throw createError.internal('Failed to update order');
    }

    console.log('✅ Order updated successfully:', updatedOrder.id);

    const response: ApiResponse = {
      success: true,
      message: 'Order updated successfully',
      data: updatedOrder
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in updateOrderComplete:', error);
    throw error;
  }
};

/**
 * Cancelar una orden con mensaje personalizado al cliente
 */
export const cancelOrderWithMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason, customer_message, send_notification = true, process_refund = false } = req.body as CancelOrderDto;

    console.log(`❌ Cancelling order ${id} with reason:`, reason);    // Verificar que la orden existe y no está ya cancelada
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
      console.error('❌ Error fetching order:', fetchError);
      throw createError.notFound(`Order with ID ${id} not found`);
    }

    if (existingOrder.status === 'cancelled') {
      throw createError.badRequest('Order is already cancelled', 'ORDER_ALREADY_CANCELLED');
    }

    if (existingOrder.status === 'delivered') {
      throw createError.badRequest('Cannot cancel a delivered order', 'CANNOT_CANCEL_DELIVERED');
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
      console.error('❌ Error cancelling order:', updateError);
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
          console.log(`✅ Cancellation email sent to ${existingOrder.users.email}`);
        } else {
          console.error(`❌ Failed to send cancellation email: ${emailResult.error}`);
        }

      } catch (emailError) {
        console.error('❌ Error sending cancellation email:', emailError);
        // No fallar la cancelación por errores de email
      }
    }

    // TODO: Implementar procesamiento de reembolso
    if (process_refund) {
      console.log(`💰 Would process refund for order ${id}, amount: ${existingOrder.total_amount}`);
      // notifications.refund_processed = true; // Cuando se implemente el servicio de pagos
    }

    console.log('✅ Order cancelled successfully:', cancelledOrder.id);

    const response: CancelOrderResponse = {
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

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in cancelOrderWithMessage:', error);
    throw error;
  }
};

/**
 * Actualizar información de shipping de una orden
 */
export const updateOrderShipping = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Admin access required', 'ADMIN_REQUIRED');
  }

  const { id } = req.params;
  const { shipping_threshold, shipping_amount } = req.body;

  try {
    console.log(`🚚 Admin updating shipping for order ${id}`);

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

    console.log('✅ Order shipping updated successfully:', updatedOrder.id);

    const response: ApiResponse = {
      success: true,
      message: 'Order shipping updated successfully',
      data: updatedOrder
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in updateOrderShipping:', error);
    throw error;
  }
};
