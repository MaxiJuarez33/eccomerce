// src/controllers/payment/status.controller.ts
import { Response } from 'express';

import { log } from '../../config/logger';
import { getPaymentById } from '../../config/mercadopago';
import { supabase } from '../../config/supabase';
import { AuthenticatedRequest } from '../../middleware';
import { createError } from '../../middleware/error.middleware';
import { ErrorCode } from '../../types/error-codes';
import { ApiResponse, PaymentStatus } from '../../types';

/**
 * Controlador para consultar y actualizar manualmente el estado del pago
 * Útil cuando los webhooks fallan o para verificación manual
 */
export const checkAndUpdatePaymentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { order_id } = req.params;
  try {
    // Verificar que la orden exista y pertenezca al usuario
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id')
      .eq('id', order_id)
      .single();

    if (orderError || !orderData) {
      throw createError.notFound('Order not found', ErrorCode.ORDER_NOT_FOUND);
    }    if (orderData.user_id !== req.user.id && !req.user.isAdmin) {
      throw createError.forbidden('Cannot access other user\'s order', ErrorCode.FORBIDDEN);
    }

    // Buscar el payment_id en la base de datos
    const { data: paymentData, error: paymentError } = await supabase
      .from('payments')
      .select('id, external_id, status')
      .eq('order_id', order_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (paymentError || !paymentData) {
      throw createError.notFound('No payment found for this order', ErrorCode.PAYMENT_NOT_FOUND);
    }

    const payment = paymentData;
    const externalId = payment.external_id;
    
    if (!externalId) {
      throw createError.badRequest('No payment reference found for this order', ErrorCode.INVALID_REQUEST_FORMAT);
    }// Verificar el estado actual del pago en MercadoPago
    let mpPayment;
    try {
      mpPayment = await getPaymentById(externalId);
      log.payment('Fetched payment from MercadoPago', { external_id: externalId });
    } catch (error) {
      throw createError.internal('Could not verify payment with MercadoPago', ErrorCode.INTERNAL_ERROR);
    }

    // Obtener el estado actual en MercadoPago
  const mpStatus = mpPayment.status;
  log.payment('MercadoPago status retrieved', { external_id: externalId, mp_status: mpStatus });
    
    // Actualizar nuestro registro según el estado en MercadoPago si es necesario
    let paymentStatus = payment.status;
    let orderStatus = null;
      switch (mpStatus) {
      case 'approved':
        paymentStatus = PaymentStatus.COMPLETED;
        orderStatus = 'processing'; // Cambio: usar string literal en lugar de OrderStatus.CONFIRMED
        break;
      case 'rejected':
      case 'cancelled':
        paymentStatus = PaymentStatus.FAILED;
        break;
      case 'in_process':
      case 'pending':
        paymentStatus = PaymentStatus.PROCESSING;
        break;
      default:
        // Mantener el estado actual
        break;
    }    // Actualizar en la base de datos si cambió el estado
    if (paymentStatus !== payment.status) {
      await supabase
        .from('payments')
        .update({
          status: paymentStatus,
          updated_at: new Date().toISOString(),
          payment_data: mpPayment
        })
        .eq('order_id', order_id);
        // Si el pago está completado, actualizar también la orden
      if (paymentStatus === PaymentStatus.COMPLETED && orderStatus) {
        await supabase
          .from('orders')
          .update({
            status: orderStatus,
            payment_status: 'paid', // Cambio: también actualizar payment_status
            updated_at: new Date().toISOString()
          })
          .eq('id', order_id);
      }
    }
    
    // Responder con el estado actualizado
    const response: ApiResponse = {
      success: true,
      message: 'Payment status checked and updated successfully',
      data: {
        order_id: parseInt(order_id),
        previous_status: payment.status,
        current_status: paymentStatus,
        mercadopago_status: mpStatus
      }
    };

    res.status(200).json(response);
  } catch (error: any) {
    log.error('checkAndUpdatePaymentStatus error', { order_id, error });
    throw error;
  }
};
