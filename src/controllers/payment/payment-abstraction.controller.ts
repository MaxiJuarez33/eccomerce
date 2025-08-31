/**
 * Payment Controller using Payment Dependency Injection
 * This replaces/supplements the existing payment controller with provider abstraction
 */

import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { createError } from '../../middleware/error.middleware';
import { paymentService } from '../../services/payment.service';
import { PaymentFactory } from '../../payment/payment.factory';
import { ApiResponse } from '../../types';

/**
 * Create payment intent using the payment abstraction layer
 */
export const createPaymentIntent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { order_id } = req.body;

  if (!order_id) {
    throw createError.badRequest('Order ID is required', 'MISSING_ORDER_ID');
  }

  try {
    console.log(`💳 Creating payment intent for order ${order_id} using payment abstraction...`);

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Get order data (you might want to use your repository here)
    // For now, I'll use the same logic as your existing controller
    const { supabase } = require('../config/supabase'); // Temp import
    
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
      throw createError.notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    if (order.status !== 'pending') {
      throw createError.badRequest('Order is not in a valid state for payment', 'INVALID_ORDER_STATE');
    }

    // Create payment using the abstraction layer
    const paymentResult = await paymentService.createPaymentFromOrder(order);

    if (!paymentResult.success) {
      console.error('❌ Payment creation failed:', paymentResult.error);
      throw createError.internal(
        `Payment creation failed: ${paymentResult.error?.message}`,
        'PAYMENT_CREATION_FAILED'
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
      console.error('❌ Error saving payment record:', paymentError.message);
      throw createError.internal(`Error creating payment record: ${paymentError.message}`);
    }

    console.log(`🎉 Payment intent created successfully: ${paymentIntent.id}`);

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
    console.error('❌ Payment intent creation error:', error);
    throw error;
  }
};

/**
 * Verify payment status using payment abstraction
 */
export const verifyPaymentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { payment_id } = req.params;

  if (!payment_id) {
    throw createError.badRequest('Payment ID is required', 'MISSING_PAYMENT_ID');
  }

  try {
    console.log(`🔍 Verifying payment status for payment ${payment_id}...`);

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Verify payment with provider
    const verificationResult = await paymentService.verifyPayment(payment_id);

    if (!verificationResult.success) {
      console.error('❌ Payment verification failed:', verificationResult.error);
      throw createError.internal(
        `Payment verification failed: ${verificationResult.error?.message}`,
        'PAYMENT_VERIFICATION_FAILED'
      );
    }

    const verification = verificationResult.data!;

    // Update payment record in database
    const { supabase } = require('../config/supabase'); // Temp import
    
    const { data: updatedPayment, error: updateError } = await supabase
      .from('payments')
      .update({
        status: verification.status,
        payment_method: verification.payment_method,
        updated_at: new Date().toISOString(),
        payment_data: verification.metadata
      })
      .eq('external_id', payment_id)
      .eq('order_id', verification.external_reference)
      .select()
      .single();

    if (updateError) {
      console.error('❌ Error updating payment record:', updateError.message);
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
    console.error('❌ Payment verification error:', error);
    throw error;
  }
};

/**
 * Process refund using payment abstraction
 */
export const processRefund = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { payment_id } = req.params;
  const { amount, reason } = req.body;

  if (!payment_id) {
    throw createError.badRequest('Payment ID is required', 'MISSING_PAYMENT_ID');
  }

  try {
    console.log(`💰 Processing refund for payment ${payment_id}...`);

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Process refund with provider
    const refundResult = await paymentService.refundPayment({
      payment_id,
      amount: amount ? parseFloat(amount) : undefined,
      reason: reason || 'requested_by_customer'
    });

    if (!refundResult.success) {
      console.error('❌ Refund processing failed:', refundResult.error);
      throw createError.internal(
        `Refund processing failed: ${refundResult.error?.message}`,
        'REFUND_PROCESSING_FAILED'
      );
    }

    const refund = refundResult.data!;

    // Update payment record in database
    const { supabase } = require('../config/supabase'); // Temp import
    
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status: 'refunded',
        updated_at: new Date().toISOString()
      })
      .eq('external_id', payment_id);

    if (updateError) {
      console.error('❌ Error updating payment record for refund:', updateError.message);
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
    console.error('❌ Refund processing error:', error);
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
    console.error('❌ Error getting provider info:', error);
    throw createError.internal('Failed to get provider information');
  }
};

/**
 * Payment webhook using abstraction (provider-agnostic)
 */
export const handlePaymentWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    console.log('🔔 Payment webhook received via abstraction layer');

    // Initialize payment service if needed
    if (!paymentService.getProvider) {
      await paymentService.initialize();
    }

    // Get signature from headers (different providers use different headers)
    const signatureHeader = req.headers['x-signature'] || 
                           req.headers['stripe-signature'] || 
                           req.headers['paypal-transmission-sig'];
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;

    // Process webhook with provider
    const webhookResult = await paymentService.processWebhook(req.body, signature);

    if (!webhookResult.processed) {
      console.error('❌ Webhook processing failed:', webhookResult.error);
      res.status(400).json({ error: webhookResult.error });
      return;
    }

    console.log('✅ Webhook processed successfully:', webhookResult);
    res.status(200).json({ received: true, processed: true });

  } catch (error: any) {
    console.error('❌ Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

/**
 * Test payment creation (for development/testing)
 */
export const createTestPayment = async (req: Request, res: Response): Promise<void> => {
  const { amount = 100 } = req.body;

  try {
    console.log(`🧪 Creating test payment for amount: ${amount}`);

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
    console.error('❌ Test payment creation error:', error);
    throw error;
  }
};
