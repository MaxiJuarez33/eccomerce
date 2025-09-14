import { Router } from 'express';

// Legacy MercadoPago-specific routes retained for backward compatibility.
// New abstraction routes live in payment-abstract.routes.ts
import * as paymentController from '../controllers/payment/mercadopago.controller';
import { checkAndUpdatePaymentStatus } from '../controllers/payment/status.controller';
import { CreatePaymentIntentFromOrderDto, RefundPaymentDto } from '../dto/payment.dto';
import { authenticate } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto } from '../middleware/validation.middleware';
// Importar la función de actualización manual de estado

const router = Router();

/**
 * @openapi
 * /payments:
 *   get:
 *     tags: [Payments]
 *     summary: List user payments
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: List of payments
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/UserPaymentsResponse' }
 *       401: { description: Unauthorized }
 * /payments/create-payment-intent:
 *   post:
 *     tags: [Payments]
 *     summary: Create payment intent (preference) from existing order
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, properties: { order_id: { type: string } }, required: [order_id] }
 *     responses:
 *       200:
 *         description: Created preference
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaymentPreferenceResponse' }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 * /payments/orders/{order_id}:
 *   get:
 *     tags: [Payments]
 *     summary: Get payment status for a specific order
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: order_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Payment status
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SinglePaymentStatus' }
 *       401: { description: Unauthorized }
 *       404: { description: Order or payment not found }
 * /payments/orders/{order_id}/check-status:
 *   post:
 *     tags: [Payments]
 *     summary: Manually re-check and update payment status
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: order_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Updated status
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SinglePaymentStatus' }
 *       401: { description: Unauthorized }
 *       404: { description: Not found }
 * /payments/{payment_id}/refund:
 *   post:
 *     tags: [Payments]
 *     summary: Request a refund for a payment
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: payment_id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ApiError' } # placeholder for refund body
 *     responses:
 *       200:
 *         description: Refund processed
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/RefundResponse' }
 *       400: { description: Cannot refund }
 *       401: { description: Unauthorized }
 *       404: { description: Not found }
 */

// Rutas que requieren autenticación
router.post(
  '/create-payment-intent',
  authenticate,
  validateDto(CreatePaymentIntentFromOrderDto),
  asyncHandler(paymentController.createPaymentPreferenceFromOrder)
);

// Obtener estado de un pago específico por ID de orden
router.get(
  '/orders/:order_id',
  authenticate,
  asyncHandler(paymentController.getPaymentStatus)
);

// Ruta para verificar y actualizar manualmente el estado de un pago
router.post(
  '/orders/:order_id/check-status',
  authenticate,
  asyncHandler(checkAndUpdatePaymentStatus)
);

// Obtener todos los pagos del usuario
router.get(
  '/',
  authenticate,
  asyncHandler(paymentController.getUserPayments)
);

// Solicitar un reembolso
router.post(
  '/:payment_id/refund',
  authenticate,
  validateDto(RefundPaymentDto),
  asyncHandler(paymentController.refundPayment)
);

// Nota: El endpoint webhook se maneja directamente en app.ts con middleware personalizado
// para acceder al cuerpo sin procesar requerido para verificación de firma

export default router;