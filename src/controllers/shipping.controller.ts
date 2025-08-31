import { Request, Response } from 'express';
import { log } from '../config/logger';
import { ShippingService } from '../services/shipping.service';
import { 
  UpdateShippingStatusDTO, 
  OrderShippingInfoDTO,
  ShippingDashboardDTO 
} from '../dto/shipping.dto';

export class ShippingController {

  /**
   * Get shipping dashboard data
   * GET /api/admin/shipping/dashboard
   */
  async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      log.info('Getting shipping dashboard data', { 
        admin_id: req.user?.id,
        requestId: req.requestId 
      });

      const dashboard: ShippingDashboardDTO = await ShippingService.getShippingDashboard();
      
      log.info('Shipping dashboard data retrieved successfully', {
        orders_count: dashboard.orders_by_status.total,
        requestId: req.requestId
      });

      res.json({
        success: true,
        data: dashboard
      });
    } catch (error) {
      log.error('Error getting shipping dashboard', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      res.status(500).json({
        success: false,
        message: 'Error getting shipping dashboard data'
      });
    }
  }  /**
   * Get all orders with shipping info
   * GET /api/admin/shipping/orders
   */
  async getAllOrders(req: Request, res: Response): Promise<void> {
    try {
      const { status, page = 1, limit = 20 } = req.query;
      
      log.info('Getting orders with shipping info', {
        status,
        page,
        limit,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      // Si no hay status, obtener todos los pedidos
      if (!status) {
        const result = await ShippingService.getAllOrdersWithShipping(
          parseInt(page as string),
          parseInt(limit as string)
        );

        log.info('All orders retrieved successfully', {
          orders_count: result.orders.length,
          total: result.total,
          requestId: req.requestId
        });

        res.json({
          success: true,
          data: result.orders,
          pagination: {
            page: parseInt(page as string),
            limit: parseInt(limit as string),
            total: result.total
          }
        });
        return;
      }

      // Si hay status, filtrar por status
      const result = await ShippingService.getOrdersByStatus(
        status as any, // Will be validated in service
        parseInt(page as string),
        parseInt(limit as string)
      );

      log.info('Orders with shipping info retrieved successfully', {
        orders_count: result.orders.length,
        total: result.total,
        status,
        requestId: req.requestId
      });

      res.json({
        success: true,
        data: result.orders,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total: result.total
        }
      });
    } catch (error) {
      log.error('Error getting orders with shipping info', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      res.status(500).json({
        success: false,
        message: 'Error getting orders with shipping info'
      });
    }
  }

  /**
   * Get single order shipping info
   * GET /api/admin/shipping/orders/:id
   */
  async getOrderById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const orderId = parseInt(id);

      if (isNaN(orderId)) {
        res.status(400).json({
          success: false,
          message: 'Invalid order ID'
        });
        return;
      }

      log.info('Getting order shipping info by ID', {
        order_id: orderId,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      const order: OrderShippingInfoDTO | null = await ShippingService.getOrderShippingDetails(orderId);

      if (!order) {
        log.warn('Order not found', {
          order_id: orderId,
          requestId: req.requestId
        });

        res.status(404).json({
          success: false,
          message: 'Order not found'
        });
        return;
      }

      log.info('Order shipping info retrieved successfully', {
        order_id: orderId,
        shipping_status: order.shipping_status,
        requestId: req.requestId
      });

      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      log.error('Error getting order shipping info', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        order_id: req.params.id,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      res.status(500).json({
        success: false,
        message: 'Error getting order shipping info'
      });
    }
  }
  /**
   * Update order shipping status
   * PUT /api/admin/shipping/orders/:id/status
   */
  async updateShippingStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const orderId = parseInt(id);

      if (isNaN(orderId)) {
        res.status(400).json({
          success: false,
          message: 'Invalid order ID'
        });
        return;
      }      // Validate required fields
      if (!req.body.shipping_status) {
        log.warn('Missing shipping_status in request body', {
          order_id: orderId,
          requestId: req.requestId
        });
        res.status(400).json({
          success: false,
          message: 'shipping_status is required'
        });
        return;
      }

      // Validate shipping_status value
      const validStatuses = ['pending_payment', 'paid', 'preparing', 'dispatched', 'shipped'];
      if (!validStatuses.includes(req.body.shipping_status)) {
        log.warn('Invalid shipping_status value', {
          order_id: orderId,
          provided_status: req.body.shipping_status,
          valid_statuses: validStatuses,
          requestId: req.requestId
        });
        res.status(400).json({
          success: false,
          message: `Invalid shipping_status. Must be one of: ${validStatuses.join(', ')}`
        });
        return;
      }

      const updateData: UpdateShippingStatusDTO = {
        orderId,
        shipping_status: req.body.shipping_status,
        tracking_number: req.body.tracking_number,
        shipping_address_json: req.body.shipping_address_json
      };

      log.info('Updating order shipping status', {
        order_id: orderId,
        new_status: updateData.shipping_status,
        tracking_number: updateData.tracking_number,
        admin_id: req.user?.id,
        requestId: req.requestId
      });const updatedOrder = await ShippingService.updateShippingStatus(updateData);

      log.order('Order shipping status updated', {
        order_id: orderId,
        old_status: 'unknown', // Service doesn't return old status
        new_status: updateData.shipping_status,
        admin_id: req.user?.id,
        tracking_number: updateData.tracking_number,
        requestId: req.requestId
      });

      res.json({
        success: true,
        data: updatedOrder,
        message: 'Shipping status updated successfully'
      });
    } catch (error) {
      log.error('Error updating shipping status', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        order_id: req.params.id,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Error updating shipping status'
      });
    }
  }

  /**
   * Get valid status transitions for an order (helper endpoint)
   * GET /api/admin/shipping/status-transitions
   */
  async getStatusTransitions(req: Request, res: Response): Promise<void> {
    try {
      log.info('Getting valid status transitions', {
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      // Return the complete status transition map for frontend
      const transitions = {
        pending_payment: ['paid', 'cancelled'],
        paid: ['preparing', 'cancelled'],
        preparing: ['dispatched', 'cancelled'],
        dispatched: ['shipped'],
        shipped: [], // Final state
        cancelled: [] // Final state
      };

      res.json({
        success: true,
        data: transitions
      });
    } catch (error) {
      log.error('Error getting valid status transitions', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        admin_id: req.user?.id,
        requestId: req.requestId
      });

      res.status(500).json({
        success: false,
        message: 'Error getting valid status transitions'
      });
    }
  }
}
