import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { CreatePaymentIntentFromOrderDto, RefundPaymentDto } from '../dto/payment.dto';
import * as paymentController from '../controllers/payment/mercadopago.controller';
// Importar la función de actualización manual de estado
import { checkAndUpdatePaymentStatus } from '../controllers/payment/status.controller';

const router = Router();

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