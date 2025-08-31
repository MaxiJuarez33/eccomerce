import { Pool } from 'pg';
import { supabase } from '../config/supabase';
import { 
  UpdateShippingStatusDTO, 
  OrderShippingInfoDTO, 
  OrdersByShippingStatusDTO,
  ShippingDashboardDTO,
  ShippingStatus 
} from '../dto/shipping.dto';
import { validateStatusTransition } from '../utils/shipping-status.utils';
import { log } from '../config/logger';

export class ShippingService {
    /**
   * Get shipping dashboard data for admin
   */
  static async getShippingDashboard(): Promise<ShippingDashboardDTO> {
    try {
      log.info('Starting getShippingDashboard');
        // Get orders count by status
      const { data: statusCounts, error: statusError } = await supabase
        .from('orders')
        .select('shipping_status, id')
        .not('shipping_status', 'is', null);

      if (statusError) {
        log.error('Error fetching status counts', { error: statusError });
        // Si la columna no existe, devolvemos datos vacíos
        if (statusError.message?.includes('column') && statusError.message?.includes('shipping_status')) {
          log.warn('shipping_status column does not exist - returning empty dashboard');
          return {
            orders_by_status: {
              pending_payment: 0,
              paid: 0,
              preparing: 0,
              dispatched: 0,
              shipped: 0,
              total: 0
            },
            orders_to_prepare: [],
            orders_to_dispatch: [],
            recent_shipments: []
          };
        }
        throw statusError;
      }

      log.info('Status counts fetched', { count: statusCounts?.length || 0 });

      // Count orders by status
      const ordersByStatus: OrdersByShippingStatusDTO = {
        pending_payment: 0,
        paid: 0,
        preparing: 0,
        dispatched: 0,
        shipped: 0,
        total: 0
      };

      statusCounts.forEach(order => {
        const status = order.shipping_status as ShippingStatus;
        if (status in ordersByStatus) {
          ordersByStatus[status]++;
          ordersByStatus.total++;
        }
      });      // Get orders that need preparation (paid status) - SIN JOINS por ahora
      const { data: ordersToPrep, error: prepError } = await supabase
        .from('orders')
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          created_at, updated_at, customer_message, internal_notes, user_id
        `)
        .eq('shipping_status', 'paid')
        .order('created_at', { ascending: true })
        .limit(10);

      if (prepError) {
        log.error('Error fetching orders to prep', { error: prepError });
        throw prepError;
      }

      // Get orders ready to dispatch (preparing status) - SIN JOINS por ahora
      const { data: ordersToDispatch, error: dispatchError } = await supabase
        .from('orders')
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          created_at, updated_at, customer_message, internal_notes, user_id
        `)
        .eq('shipping_status', 'preparing')
        .order('created_at', { ascending: true })
        .limit(10);

      if (dispatchError) {
        log.error('Error fetching orders to dispatch', { error: dispatchError });
        throw dispatchError;
      }

      // Get recent shipments - SIN JOINS por ahora
      const { data: recentShipments, error: shipmentsError } = await supabase
        .from('orders')
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          shipped_at, tracking_number, dispatched_at, user_id
        `)
        .eq('shipping_status', 'shipped')
        .order('shipped_at', { ascending: false })
        .limit(10);

      if (shipmentsError) {
        log.error('Error fetching recent shipments', { error: shipmentsError });
        throw shipmentsError;
      }      // Format orders - SIN datos de usuario por ahora
      const formatOrder = (order: any): OrderShippingInfoDTO => ({
        id: order.id,
        order_number: order.order_number,
        shipping_status: order.shipping_status,
        tracking_number: order.tracking_number,
        dispatched_at: order.dispatched_at,
        shipped_at: order.shipped_at,
        customer_message: order.customer_message,
        internal_notes: order.internal_notes,
        created_at: order.created_at,
        updated_at: order.updated_at,
        customer_email: 'customer@example.com', // Temporal - sin join
        customer_name: 'Customer Name', // Temporal - sin join
        total_amount: parseFloat(order.total_amount || 0),
        shipping_cost: parseFloat(order.shipping_cost || 0)
      });

      return {
        orders_by_status: ordersByStatus,
        orders_to_prepare: ordersToPrep.map(formatOrder),
        orders_to_dispatch: ordersToDispatch.map(formatOrder),
        recent_shipments: recentShipments.map(formatOrder)
      };    } catch (error) {
      log.error('Error getting shipping dashboard', { 
        error: error instanceof Error ? error.message : error,
        stack: error instanceof Error ? error.stack : undefined 
      });
      throw new Error(`Failed to get shipping dashboard data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get orders by shipping status with pagination
   */
  static async getOrdersByStatus(
    status: ShippingStatus,
    page: number = 1,
    limit: number = 20
  ): Promise<{ orders: OrderShippingInfoDTO[], total: number }> {
    try {
      const offset = (page - 1) * limit;

      // Get total count
      const { count, error: countError } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('shipping_status', status);

      if (countError) throw countError;      // Get orders with customer info - SIN JOINS por ahora
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          tracking_number, dispatched_at, shipped_at, customer_message,
          internal_notes, created_at, updated_at, shipping_address_json, user_id
        `)
        .eq('shipping_status', status)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);if (ordersError) throw ordersError;      const formattedOrders: OrderShippingInfoDTO[] = orders.map((order: any) => ({
        id: order.id,
        order_number: order.order_number,
        shipping_status: order.shipping_status,
        tracking_number: order.tracking_number,
        dispatched_at: order.dispatched_at,
        shipped_at: order.shipped_at,
        shipping_address_json: order.shipping_address_json,
        customer_message: order.customer_message,
        internal_notes: order.internal_notes,
        created_at: order.created_at,
        updated_at: order.updated_at,
        customer_email: 'customer@example.com', // Temporal - sin join
        customer_name: 'Customer Name', // Temporal - sin join
        total_amount: parseFloat(order.total_amount || 0),
        shipping_cost: parseFloat(order.shipping_cost || 0)
      }));

      return {
        orders: formattedOrders,
        total: count || 0
      };

    } catch (error) {
      log.error('Error getting orders by status', { error, status });
      throw new Error(`Failed to get orders with status: ${status}`);
    }
  }

  /**
   * Update shipping status of an order
   */
  static async updateShippingStatus(updateData: UpdateShippingStatusDTO): Promise<OrderShippingInfoDTO> {
    try {
      // Get current order
      const { data: currentOrder, error: fetchError } = await supabase
        .from('orders')
        .select('shipping_status')
        .eq('id', updateData.orderId)
        .single();

      if (fetchError) throw fetchError;
      if (!currentOrder) throw new Error('Order not found');

      // Validate transition
      const transition = validateStatusTransition(
        currentOrder.shipping_status,
        updateData.shipping_status
      );

      if (!transition.is_valid) {
        throw new Error(`Invalid status transition from ${transition.from_status} to ${transition.to_status}`);
      }

      // Validate required fields
      if (transition.requires_tracking && !updateData.tracking_number) {
        throw new Error('Tracking number is required for this status change');
      }

      // Prepare update data
      const updateFields: any = {
        shipping_status: updateData.shipping_status,
        updated_at: new Date().toISOString()
      };

      // Add conditional fields
      if (updateData.tracking_number) {
        updateFields.tracking_number = updateData.tracking_number;
      }

      if (updateData.dispatched_at) {
        updateFields.dispatched_at = updateData.dispatched_at.toISOString();
      }

      if (updateData.shipping_address_json) {
        updateFields.shipping_address_json = updateData.shipping_address_json;
      }

      if (updateData.internal_notes) {
        updateFields.internal_notes = updateData.internal_notes;
      }

      // Set timestamps based on status
      if (updateData.shipping_status === 'dispatched' && !updateFields.dispatched_at) {
        updateFields.dispatched_at = new Date().toISOString();
      }

      if (updateData.shipping_status === 'shipped' && !updateFields.shipped_at) {
        updateFields.shipped_at = new Date().toISOString();
      }      // Update order - SIN JOINS por ahora
      const { data: updatedOrder, error: updateError } = await supabase
        .from('orders')
        .update(updateFields)
        .eq('id', updateData.orderId)
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          tracking_number, dispatched_at, shipped_at, customer_message,
          internal_notes, created_at, updated_at, shipping_address_json, user_id
        `)
        .single();

      if (updateError) {
        log.error('Error updating order', { error: updateError });
        throw updateError;
      }

      log.success('Shipping status updated', {
        orderId: updateData.orderId,
        fromStatus: currentOrder.shipping_status,
        toStatus: updateData.shipping_status,
        trackingNumber: updateData.tracking_number
      });      return {
        id: updatedOrder.id,
        order_number: updatedOrder.order_number,
        shipping_status: updatedOrder.shipping_status,
        tracking_number: updatedOrder.tracking_number,
        dispatched_at: updatedOrder.dispatched_at,
        shipped_at: updatedOrder.shipped_at,
        shipping_address_json: updatedOrder.shipping_address_json,
        customer_message: updatedOrder.customer_message,
        internal_notes: updatedOrder.internal_notes,
        created_at: updatedOrder.created_at,
        updated_at: updatedOrder.updated_at,
        customer_email: 'customer@example.com', // Temporal - sin join
        customer_name: 'Customer Name', // Temporal - sin join
        total_amount: parseFloat(updatedOrder.total_amount || 0),
        shipping_cost: parseFloat(updatedOrder.shipping_cost || 0)
      };

    } catch (error) {
      log.error('Error updating shipping status', { error, orderId: updateData.orderId });
      throw error;
    }
  }
  /**
   * Get detailed shipping info for a specific order
   */
  static async getOrderShippingDetails(orderId: number): Promise<OrderShippingInfoDTO> {
    try {
      const { data: order, error } = await supabase
        .from('orders')
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          tracking_number, dispatched_at, shipped_at, customer_message,
          internal_notes, created_at, updated_at, shipping_address_json, user_id
        `)
        .eq('id', orderId)
        .single();

      if (error) {
        log.error('Error fetching order details', { error, orderId });
        throw error;
      }
      if (!order) throw new Error('Order not found');

      // Por ahora sin items summary - sin joins
      const itemsCount = 1; // Temporal
      const itemsSummary = 'Items summary not available'; // Temporal

      return {
        id: order.id,
        order_number: order.order_number,
        shipping_status: order.shipping_status,
        tracking_number: order.tracking_number,
        dispatched_at: order.dispatched_at,
        shipped_at: order.shipped_at,
        shipping_address_json: order.shipping_address_json,
        customer_message: order.customer_message,
        internal_notes: order.internal_notes,
        created_at: order.created_at,
        updated_at: order.updated_at,
        customer_email: 'customer@example.com', // Temporal - sin join
        customer_name: 'Customer Name', // Temporal - sin join
        total_amount: parseFloat(order.total_amount || 0),
        shipping_cost: parseFloat(order.shipping_cost || 0),
        items_count: itemsCount,
        items_summary: itemsSummary
      };

    } catch (error) {
      log.error('Error getting order shipping details', { error, orderId });
      throw new Error('Failed to get order shipping details');
    }
  }

  /**
   * Bulk update shipping status for multiple orders
   */
  static async bulkUpdateShippingStatus(
    orderIds: number[],
    newStatus: ShippingStatus,
    internal_notes?: string
  ): Promise<{ updated: number, errors: number }> {
    try {
      let updated = 0;
      let errors = 0;

      for (const orderId of orderIds) {
        try {
          await this.updateShippingStatus({
            orderId,
            shipping_status: newStatus,
            internal_notes
          });
          updated++;
        } catch (error) {
          log.error('Error in bulk update', { error, orderId });
          errors++;
        }
      }

      log.info('Bulk shipping status update completed', {
        totalOrders: orderIds.length,
        updated,
        errors,
        newStatus
      });

      return { updated, errors };

    } catch (error) {
      log.error('Error in bulk shipping status update', { error });
      throw new Error('Failed to bulk update shipping status');
    }
  }

  /**
   * Get all orders with shipping info (without status filter)
   */
  static async getAllOrdersWithShipping(
    page: number = 1,
    limit: number = 20
  ): Promise<{ orders: OrderShippingInfoDTO[], total: number }> {
    try {
      const offset = (page - 1) * limit;

      log.info('Fetching all orders with shipping info', { page, limit, offset });

      // Get total count
      const { count, error: countError } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true });

      if (countError) {
        log.error('Error counting orders', { error: countError });
        throw countError;
      }

      // Get orders - SIN JOINS por ahora
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id, order_number, shipping_status, total_amount, shipping_cost,
          tracking_number, dispatched_at, shipped_at, customer_message,
          internal_notes, created_at, updated_at, shipping_address_json, user_id
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (ordersError) {
        log.error('Error fetching orders', { error: ordersError });
        throw ordersError;
      }

      log.info('Orders fetched successfully', { 
        orders_count: orders?.length || 0, 
        total_count: count || 0 
      });

      const formattedOrders: OrderShippingInfoDTO[] = orders.map((order: any) => ({
        id: order.id,
        order_number: order.order_number,
        shipping_status: order.shipping_status || 'pending_payment', // Default status
        tracking_number: order.tracking_number,
        dispatched_at: order.dispatched_at,
        shipped_at: order.shipped_at,
        shipping_address_json: order.shipping_address_json,
        customer_message: order.customer_message,
        internal_notes: order.internal_notes,
        created_at: order.created_at,
        updated_at: order.updated_at,
        customer_email: 'customer@example.com', // Temporal - sin join
        customer_name: 'Customer Name', // Temporal - sin join
        total_amount: parseFloat(order.total_amount || 0),
        shipping_cost: parseFloat(order.shipping_cost || 0)
      }));

      return {
        orders: formattedOrders,
        total: count || 0
      };

    } catch (error) {
      log.error('Error getting all orders with shipping info', { error });
      throw new Error(`Failed to get all orders with shipping info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
