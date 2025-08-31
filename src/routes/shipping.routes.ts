import { Router } from 'express';
import { ShippingController } from '../controllers/shipping.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();
const shippingController = new ShippingController();

/**
 * @route GET /api/admin/shipping/dashboard
 * @desc Get shipping dashboard data for admin
 * @access Admin only
 */
router.get('/dashboard', 
  authenticate, 
  requireAdmin, 
  shippingController.getDashboard.bind(shippingController)
);

/**
 * @route GET /api/admin/shipping/orders
 * @desc Get all orders with shipping info (with optional status filter and pagination)
 * @access Admin only
 * @query status - Filter by shipping status
 * @query page - Page number (default 1)
 * @query limit - Items per page (default 20)
 */
router.get('/orders', 
  authenticate, 
  requireAdmin, 
  shippingController.getAllOrders.bind(shippingController)
);

/**
 * @route GET /api/admin/shipping/orders/:id
 * @desc Get single order shipping info
 * @access Admin only
 */
router.get('/orders/:id', 
  authenticate, 
  requireAdmin, 
  shippingController.getOrderById.bind(shippingController)
);

/**
 * @route PUT /api/admin/shipping/orders/:id/status
 * @desc Update order shipping status
 * @access Admin only
 * @body shipping_status - New shipping status
 * @body tracking_number - Optional tracking number
 * @body admin_notes - Optional admin notes
 */
router.put('/orders/:id/status', 
  authenticate, 
  requireAdmin, 
  shippingController.updateShippingStatus.bind(shippingController)
);

/**
 * @route GET /api/admin/shipping/status-transitions
 * @desc Get valid status transitions (helper endpoint for UI)
 * @access Admin only
 */
router.get('/status-transitions', 
  authenticate, 
  requireAdmin, 
  shippingController.getStatusTransitions.bind(shippingController)
);

export default router;
