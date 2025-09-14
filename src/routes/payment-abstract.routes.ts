import { Router } from 'express';

import { authenticate } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto } from '../middleware/validation.middleware';
import { CreatePaymentIntentFromOrderDto, RefundPaymentDto } from '../dto/payment.dto';
import {
  createPaymentIntent,
  verifyPaymentStatus,
  processRefund,
  getProviderInfo,
  createTestPayment,
  handlePaymentWebhook
} from '../controllers/payment/payment-abstraction.controller';

// Abstraction-based payment routes (multi-provider ready)
const router = Router();

// Create payment intent from order
router.post(
  '/create-payment-intent',
  authenticate,
  validateDto(CreatePaymentIntentFromOrderDto),
  asyncHandler(createPaymentIntent)
);

// Verify payment status
router.get(
  '/verify/:payment_id',
  authenticate,
  asyncHandler(verifyPaymentStatus)
);

// Refund payment
router.post(
  '/:payment_id/refund',
  authenticate,
  validateDto(RefundPaymentDto),
  asyncHandler(processRefund)
);

// Provider info
router.get(
  '/provider/info',
  authenticate,
  asyncHandler(getProviderInfo)
);

// Test payment (dev only)
router.post(
  '/test',
  authenticate,
  asyncHandler(createTestPayment)
);

// Webhook (generic). NOTE: raw body handling is already wired in app.ts for existing webhook path.
router.post(
  '/webhook',
  asyncHandler(handlePaymentWebhook)
);

export default router;
