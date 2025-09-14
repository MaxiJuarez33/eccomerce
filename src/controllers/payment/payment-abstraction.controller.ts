/**
 * Payment Controller using Payment Dependency Injection
 * This replaces/supplements the existing payment controller with provider abstraction
 */

import { Request, Response } from 'express';

import { log } from '../../config/logger';
import { supabase } from '../../config/supabase';
import { AuthenticatedRequest } from '../../middleware';
import { createError } from '../../middleware/error.middleware';
import { ErrorCode } from '../../types/error-codes';
import { PaymentFactory } from '../../payment/payment.factory';
import { paymentService } from '../../services/payment.service';
import { ApiResponse } from '../../types';
import { PaymentInitRequest, RefundRequestBody, ProviderVerificationResult } from '../../types/payment-domain';
import { signatureVerifier } from '../../payment/webhook-signature';

/**
 * Create payment intent using the payment abstraction layer
 */
export const createPaymentIntent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { order_id } = req.body as PaymentInitRequest;

  if (!order_id) {
    throw createError.badRequest('Order ID is required', ErrorCode.MISSING_REQUIRED_FIELDS);
  }

  try {
  log.payment('Creating payment intent (abstraction)', { order_id, action: 'create_intent' });

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Get order data (you might want to use your repository here)
    // For now, I'll use the same logic as your existing controller
    // Order lookup
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (
            id,
            name,
            description,
            price,
            image_folder
          )
        )
      `)
      .eq('id', order_id)
      .eq('user_id', req.user.id)
      .single();

    if (orderError || !order) {
      throw createError.notFound('Order not found', ErrorCode.ORDER_NOT_FOUND);
    }

    if (order.status !== 'pending') {
      throw createError.badRequest('Order is not in a valid state for payment', ErrorCode.INVALID_ORDER_STATE);
    }

    // Create payment using the abstraction layer
  const paymentResult = await paymentService.createPaymentFromOrder(order);

    if (!paymentResult.success) {
      log.error('Payment creation failed', { order_id, error: paymentResult.error });
      throw createError.internal(
        `Payment creation failed: ${paymentResult.error?.message}`,
        ErrorCode.PAYMENT_CREATION_FAILED
      );
    }

    const paymentIntent = paymentResult.data!;

    // Save payment record in database
    const { data: paymentData, error: paymentError } = await supabase
      .from('payments')
      .insert({
        order_id: order.id,
        amount: order.total_amount,
        status: 'pending',
        payment_method: paymentService.getProviderInfo().name,
        payment_gateway: paymentService.getProviderInfo().name,
        provider: paymentService.getProviderInfo().name,
        external_id: paymentIntent.id
      })
      .select()
      .single();

    if (paymentError) {
      log.error('Error saving payment record', { order_id, error: paymentError });
      throw createError.internal(`Error creating payment record: ${paymentError.message}`);
    }

    log.success('Payment intent created', { order_id, payment_intent_id: paymentIntent.id });

    const response: ApiResponse = {
      success: true,
      data: {
        preference_id: paymentIntent.id,
        init_point: paymentIntent.init_point,
        sandbox_init_point: paymentIntent.sandbox_init_point,
        payment_id: paymentData.id,
        amount: order.total_amount,
        provider: paymentService.getProviderInfo().name,
        external_reference: paymentIntent.external_reference
      },
      message: 'Payment intent created successfully'
    };

    res.status(200).json(response);

  } catch (error: any) {
    log.error('Payment intent creation error', { order_id, error });
    throw error;
  }
};

/**
 * Verify payment status using payment abstraction
 */
export const verifyPaymentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { payment_id } = req.params;

  if (!payment_id) {
    throw createError.badRequest('Payment ID is required', ErrorCode.MISSING_REQUIRED_FIELDS);
  }

  try {
  log.payment('Verifying payment status', { payment_id, action: 'verify_status' });

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Verify payment with provider
  const verificationResult = await paymentService.verifyPayment(payment_id);

    if (!verificationResult.success) {
      log.error('Payment verification failed', { payment_id, error: verificationResult.error });
      throw createError.internal(
        `Payment verification failed: ${verificationResult.error?.message}`,
        ErrorCode.PAYMENT_VERIFICATION_FAILED
      );
    }

    const verification = verificationResult.data as ProviderVerificationResult; // now strongly typed

    // Update payment record in database
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status: verification.status,
        payment_method: verification.payment_method,
        updated_at: new Date().toISOString(),
        payment_data: verification.metadata
      })
      .eq('external_id', payment_id)
      .eq('order_id', verification.external_reference)
      ;

    if (updateError) {
      log.error('Error updating payment record during verification', { payment_id, error: updateError });
    }

    const response: ApiResponse = {
      success: true,
      data: {
        payment_id: verification.id,
        status: verification.status,
        status_detail: verification.status_detail,
        amount: verification.amount,
        currency: verification.currency,
        payment_method: verification.payment_method,
        external_reference: verification.external_reference,
        transaction_id: verification.transaction_id,
        provider: paymentService.getProviderInfo().name,
        updated_at: verification.updated_at
      },
      message: 'Payment status verified successfully'
    };

    res.status(200).json(response);

  } catch (error: any) {
    log.error('Payment verification error', { payment_id, error });
    throw error;
  }
};

/**
 * Process refund using payment abstraction
 */
export const processRefund = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { payment_id } = req.params;
  const { amount, reason } = req.body as RefundRequestBody;

  if (!payment_id) {
    throw createError.badRequest('Payment ID is required', ErrorCode.MISSING_REQUIRED_FIELDS);
  }

  try {
  log.payment('Processing refund', { payment_id, amount, action: 'refund' });

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Process refund with provider
    const numericAmount = amount === undefined ? undefined : (typeof amount === 'number' ? amount : parseFloat(String(amount)));
    const allowedReasons = ['duplicate','fraudulent','requested_by_customer','other'] as const;
    const resolvedReason = (reason && allowedReasons.includes(reason as any) ? reason : 'requested_by_customer') as (typeof allowedReasons)[number];
    const refundResult = await paymentService.refundPayment({
      payment_id,
      amount: numericAmount,
      reason: resolvedReason
    });

    if (!refundResult.success) {
      log.error('Refund processing failed', { payment_id, error: refundResult.error });
      throw createError.internal(
        `Refund processing failed: ${refundResult.error?.message}`,
        ErrorCode.REFUND_PROCESSING_FAILED
      );
    }

    const refund = refundResult.data!;

    // Update payment record in database
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status: 'refunded',
        updated_at: new Date().toISOString()
      })
      .eq('external_id', payment_id);

    if (updateError) {
      log.error('Error updating payment record for refund', { payment_id, error: updateError });
    }

    // TODO: Also update order status to 'refunded' if needed

    const response: ApiResponse = {
      success: true,
      data: {
        refund_id: refund.id,
        payment_id: refund.payment_id,
        amount: refund.amount,
        status: refund.status,
        reason: refund.reason,
        provider: paymentService.getProviderInfo().name,
        created_at: refund.created_at
      },
      message: 'Refund processed successfully'
    };

    res.status(200).json(response);

  } catch (error: any) {
    log.error('Refund processing error', { payment_id, error });
    throw error;
  }
};

/**
 * Get payment provider information
 */
export const getProviderInfo = async (req: Request, res: Response): Promise<void> => {
  try {
    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    const providerInfo = paymentService.getProviderInfo();
    const config = PaymentFactory.getPaymentConfig();

    const response: ApiResponse = {
      success: true,
      data: {
        provider: providerInfo.name,
        environment: config.environment,
        supported_currencies: providerInfo.supportedCurrencies,
        supported_payment_methods: providerInfo.supportedPaymentMethods,
        health_status: await paymentService.healthCheck()
      },
      message: 'Provider information retrieved successfully'
    };

    res.status(200).json(response);

  } catch (error: any) {
    log.error('Error getting provider info', { error });
    throw createError.internal('Failed to get provider information');
  }
};

/**
 * Payment webhook using abstraction (provider-agnostic)
 */
export const handlePaymentWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    log.webhook('Payment webhook received (abstraction layer)');

    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    const provider = paymentService.getProviderInfo().name;
    const signatureHeader = req.headers['x-signature'] || req.headers['stripe-signature'] || req.headers['paypal-transmission-sig'];
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;
    const rawBody = (req as any).rawBody ? (req as any).rawBody : JSON.stringify(req.body);

    const verification = signatureVerifier.verify({
      provider,
      rawBody,
      headers: req.headers as Record<string, any>,
      secret: process.env.STRIPE_WEBHOOK_SECRET
    });

    if (!verification.valid) {
      log.warn('Webhook signature invalid', { provider, reason: verification.reason });
      res.status(400).json({ error: 'Invalid webhook signature', reason: verification.reason });
      return;
    }

    const webhookResult = await paymentService.processWebhook(req.body, signature);

    if (!webhookResult.processed) {
      log.error('Webhook processing failed', { error: webhookResult.error });
      res.status(400).json({ error: webhookResult.error });
      return;
    }

    log.success('Webhook processed successfully', { provider });
    res.status(200).json({ received: true, processed: true, signature_verified: true });
  } catch (error: any) {
    log.error('Webhook processing error', { error });
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

/**
 * Test payment creation (for development/testing)
 */
export const createTestPayment = async (req: Request, res: Response): Promise<void> => {
  const { amount = 100 } = req.body;

  try {
  log.payment('Creating test payment', { amount, action: 'create_test_payment' });

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    const testPayment = await paymentService.createTestPayment(amount);

    if (!testPayment.success) {
      throw createError.internal(`Test payment failed: ${testPayment.error?.message}`);
    }

    const response: ApiResponse = {
      success: true,
      data: testPayment.data,
      message: 'Test payment created successfully'
    };

    res.status(200).json(response);

  } catch (error: any) {
    log.error('Test payment creation error', { amount, error });
    throw error;
  }
};
