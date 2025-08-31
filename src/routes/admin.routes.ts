import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams, validateQuery } from '../middleware/validation.middleware';
import { 
  GetAllOrdersQueryDto, 
  UpdateOrderStatusDto, 
  OrderSearchDto,
  OrderStatsQueryDto,
  AdminOrderParamsDto,
  BulkOrderStatusUpdateDto,
  FullOrderUpdateDto,
  CancelOrderDto
} from '../dto/order.admin.dto';
import { UpdateOrderShippingDto } from '../dto/order.dto';
import * as orderAdminController from '../controllers/order.admin.controller';

const router = Router();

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
