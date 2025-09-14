import { Router } from 'express';

import * as orderController from '../controllers/order.controller';
import { CreateOrderDto, OrderParamsDto } from '../dto/order.dto';
import { authenticate } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';

const router = Router();

/**
 * @openapi
 * /orders:
 *   get:
 *     tags: [Orders]
 *     summary: List current user's orders
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: List of orders
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedOrders' }
 *       401: { description: Unauthorized }
 *   post:
 *     tags: [Orders]
 *     summary: Create a new order from current cart
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               address_id: { type: string }
 *               payment_method: { type: string }
 *     responses:
 *       201:
 *         description: Created
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SingleOrder' }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get order by ID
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
 *       404: { description: Not found }
 *       401: { description: Unauthorized }
 * /orders/{id}/cancel:
 *   put:
 *     tags: [Orders]
 *     summary: Cancel an order (if cancellable)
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
 *       404: { description: Not found }
 *       401: { description: Unauthorized }
 */

// All order routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(orderController.getOrders));
router.post('/', validateDto(CreateOrderDto), asyncHandler(orderController.createOrder));
router.get('/:id', validateParams(OrderParamsDto), asyncHandler(orderController.getOrderById));
router.put('/:id/cancel', validateParams(OrderParamsDto), asyncHandler(orderController.cancelOrder));

export default router;