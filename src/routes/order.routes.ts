import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { CreateOrderDto, OrderParamsDto } from '../dto/order.dto';
import * as orderController from '../controllers/order.controller';

const router = Router();

// All order routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(orderController.getOrders));
router.post('/', validateDto(CreateOrderDto), asyncHandler(orderController.createOrder));
router.get('/:id', validateParams(OrderParamsDto), asyncHandler(orderController.getOrderById));
router.put('/:id/cancel', validateParams(OrderParamsDto), asyncHandler(orderController.cancelOrder));

export default router;