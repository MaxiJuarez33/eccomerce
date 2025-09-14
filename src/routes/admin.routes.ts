import { Router } from 'express';

import * as orderAdminController from '../controllers/order.admin.controller';
import { 
  GetAllOrdersQueryDto, 
  UpdateOrderStatusDto, 
  OrderStatsQueryDto,
  AdminOrderParamsDto,
  FullOrderUpdateDto,
  CancelOrderDto
} from '../dto/order.admin.dto';
import { UpdateOrderShippingDto } from '../dto/order.dto';
import { authenticate, requireAdmin } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams, validateQuery } from '../middleware/validation.middleware';

const router = Router();

/**
 * @openapi
 * /admin/orders:
 *   get:
 *     tags: [Admin]
 *     summary: List all orders with filters (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *       - in: query
 *         name: status
 *         schema: { $ref: '#/components/schemas/OrderStatus' }
 *     responses:
 *       200:
 *         description: Paginated orders, admin view
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedOrders' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 * /admin/orders/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Order statistics (admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Statistics summary
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrderStatistics' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 * /admin/orders/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Get any order by ID (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Order
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrder' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 * /admin/orders/{id}/status:
 *   put:
 *     tags: [Admin]
 *     summary: Update order status (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Updated
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrder' }
 *       400: { description: Invalid transition }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 * /admin/orders/{id}/complete:
 *   put:
 *     tags: [Admin]
 *     summary: Update multiple order fields (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Updated
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrder' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 * /admin/orders/{id}/cancel:
 *   put:
 *     tags: [Admin]
 *     summary: Cancel order with message (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Cancelled
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrder' }
 *       400: { description: Cannot cancel }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 * /admin/orders/{id}/shipping:
 *   put:
 *     tags: [Admin]
 *     summary: Update shipping details (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Updated
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrder' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 */

// All admin routes require authentication and admin privileges
router.use(authenticate);
router.use(requireAdmin);

// GET /admin/orders - Get all orders with filters and pagination
router.get(
  '/orders',
  validateQuery(GetAllOrdersQueryDto),
  asyncHandler(orderAdminController.getAllOrders)
);

// GET /admin/orders/stats - Get order statistics
router.get(
  '/orders/stats',
  validateQuery(OrderStatsQueryDto),
  asyncHandler(orderAdminController.getOrderStatistics)
);

// GET /admin/orders/:id - Get specific order by ID (admin can see any order)
router.get(
  '/orders/:id',
  validateParams(AdminOrderParamsDto),
  asyncHandler(orderAdminController.getOrderByIdAdmin)
);

// PUT /admin/orders/:id/status - Update order status
router.put(
  '/orders/:id/status',
  validateParams(AdminOrderParamsDto),
  validateDto(UpdateOrderStatusDto),
  asyncHandler(orderAdminController.updateOrderStatus)
);

// PUT /admin/orders/:id/complete - Update complete order (multiple fields)
router.put(
  '/orders/:id/complete',
  validateParams(AdminOrderParamsDto),
  validateDto(FullOrderUpdateDto),
  asyncHandler(orderAdminController.updateOrderComplete)
);

// PUT /admin/orders/:id/cancel - Cancel order with message to customer
router.put(
  '/orders/:id/cancel',
  validateParams(AdminOrderParamsDto),
  validateDto(CancelOrderDto),
  asyncHandler(orderAdminController.cancelOrderWithMessage)
);

// PUT /admin/orders/:id/shipping - Update order shipping information
router.put(
  '/orders/:id/shipping',
  validateParams(AdminOrderParamsDto),
  validateDto(UpdateOrderShippingDto),
  asyncHandler(orderAdminController.updateOrderShipping)
);

// TODO: Implementar en futuras iteraciones
// GET /admin/orders/search - Advanced search
// router.get(
//   '/orders/search',
//   validateQuery(OrderSearchDto),
//   asyncHandler(orderAdminController.searchOrders)
// );

// PUT /admin/orders/bulk-status - Bulk status update
// router.put(
//   '/orders/bulk-status',
//   validateDto(BulkOrderStatusUpdateDto),
//   asyncHandler(orderAdminController.bulkUpdateStatus)
// );

export default router;
