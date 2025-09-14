/**
 * MercadoPago Payment Provider
 * Integrates with your existing MercadoPago implementation
 */

import { log } from '../config';
import { createPaymentPreference, getPaymentById } from '../config/mercadopago';
import { 
  IPaymentProvider,
  PaymentConfig,
  PaymentProvider,
  PaymentIntentData,
  PaymentResponse,
  PaymentIntent,
  PaymentVerification,
  RefundRequest,
  RefundResult,
  WebhookPayload,
  WebhookResult,
  PaymentStatus,
  Currency,
  PaymentMethod,
  PaymentError
} from '../interfaces/payment.interface';

// Import your existing MercadoPago functions

export class MercadoPagoProvider implements IPaymentProvider {
  private config: PaymentConfig | null = null;
  private configured = false;

  async configure(config: PaymentConfig): Promise<void> {
    if (config.provider !== 'mercadopago') {
      throw new Error('Invalid provider for MercadoPagoProvider');
    }

    if (!config.mercadopagoAccessToken) {
      throw new Error('MercadoPago access token is required');
    }

    // Validate environment variables are set
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      process.env.MERCADOPAGO_ACCESS_TOKEN = config.mercadopagoAccessToken;
    }
    
    if (config.mercadopagoPublicKey && !process.env.MERCADOPAGO_PUBLIC_KEY) {
      process.env.MERCADOPAGO_PUBLIC_KEY = config.mercadopagoPublicKey;
    }

    this.config = config;
    this.configured = true;
  }

  isConfigured(): boolean {
    return this.configured && this.config !== null;
  }

  async createPaymentIntent(data: PaymentIntentData): Promise<PaymentResponse<PaymentIntent>> {
    if (!this.isConfigured()) {
      return this.createErrorResponse('PROVIDER_NOT_CONFIGURED', 'Provider not configured');
    }

    try {
      // Convert our standard format to MercadoPago format
      const mercadopagoItems = data.items.map(item => ({
        id: item.id,
        title: item.title,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        picture_url: item.picture_url
      }));

      // Use your existing function
      const preference = await createPaymentPreference(
        mercadopagoItems,
        data.metadata || {},
        data.payer || {}
      );

      const paymentIntent: PaymentIntent = {
        id: preference.id,
        init_point: preference.init_point,
        sandbox_init_point: preference.sandbox_init_point,
        external_reference: data.external_reference,
        status: 'pending',
        created_at: new Date().toISOString()
      };

      return {
        success: true,
        data: paymentIntent,
        provider_data: preference
      };

    } catch (error: any) {
  log.error('MercadoPago createPaymentIntent error', { error, module: 'payment', provider: 'mercadopago' });
      return this.createErrorResponse(
        'PAYMENT_CREATION_FAILED',
        error.message || 'Failed to create payment intent',
        error
      );
    }
  }

  async verifyPayment(paymentId: string): Promise<PaymentResponse<PaymentVerification>> {
    if (!this.isConfigured()) {
      return this.createErrorResponse('PROVIDER_NOT_CONFIGURED', 'Provider not configured');
    }

    try {
      // Use your existing function
      const payment = await getPaymentById(paymentId);

      const verification: PaymentVerification = {
        id: payment.id.toString(),
        status: this.mapMercadoPagoStatus(payment.status),
        status_detail: payment.status_detail,
        amount: payment.transaction_amount || 0,
        currency: (payment.currency_id || 'ARS') as Currency,
        payment_method: this.mapPaymentMethod(payment.payment_method_id),
        external_reference: payment.external_reference,
        payer_email: payment.payer?.email,
        transaction_id: payment.id.toString(),
        created_at: payment.date_created || new Date().toISOString(),
        updated_at: payment.date_last_updated,
        metadata: {
          status_detail: payment.status_detail,
          payment_method_id: payment.payment_method_id,
          payment_type_id: payment.payment_type_id
        }
      };

      return {
        success: true,
        data: verification,
        provider_data: payment
      };

    } catch (error: any) {
  log.error('MercadoPago verifyPayment error', { error, module: 'payment', provider: 'mercadopago', paymentId });
      return this.createErrorResponse(
        'PAYMENT_VERIFICATION_FAILED',
        error.message || 'Failed to verify payment',
        error
      );
    }
  }

  async refundPayment(_request: RefundRequest): Promise<PaymentResponse<RefundResult>> {
    if (!this.isConfigured()) {
      return this.createErrorResponse('PROVIDER_NOT_CONFIGURED', 'Provider not configured');
    }

    try {
      void _request; // mark parameter as used
      // TODO: Implement refund using MercadoPago refund API
      // For now, return a placeholder
      throw new Error('Refund functionality not yet implemented for MercadoPago');

    } catch (error: any) {
  log.error('MercadoPago refundPayment error', { error, module: 'payment', provider: 'mercadopago' });
      return this.createErrorResponse(
        'REFUND_FAILED',
        error.message || 'Failed to refund payment',
        error
      );
    }
  }

  async getRefund(refundId: string): Promise<PaymentResponse<RefundResult>> {
    if (!this.isConfigured()) {
      return this.createErrorResponse('PROVIDER_NOT_CONFIGURED', 'Provider not configured');
    }

    try {
      // TODO: Implement get refund using MercadoPago API
      throw new Error('Get refund functionality not yet implemented for MercadoPago');

    } catch (error: any) {
  log.error('MercadoPago getRefund error', { error, module: 'payment', provider: 'mercadopago', refundId });
      return this.createErrorResponse(
        'GET_REFUND_FAILED',
        error.message || 'Failed to get refund',
        error
      );
    }
  }

  verifyWebhookSignature(_payload: string, _signature: string): boolean {
    void _payload; void _signature; // mark parameters as used
    // TODO: Implement MercadoPago webhook signature verification
    // For now, return true (your current implementation might not check signatures)
    return true;
  }

  async processWebhook(payload: WebhookPayload): Promise<WebhookResult> {
    try {
      // This would integrate with your existing webhook controller logic
      // For now, return a basic result
      return {
        processed: true,
        payment_id: payload.data?.id,
        action_taken: 'payment_status_updated'
      };

    } catch (error: any) {
  log.error('MercadoPago processWebhook error', { error, module: 'payment', provider: 'mercadopago' });
      return {
        processed: false,
        error: error.message
      };
    }
  }

  getProvider(): PaymentProvider {
    return 'mercadopago';
  }

  getSupportedCurrencies(): Currency[] {
    return ['ARS', 'BRL', 'MXN', 'USD']; // MercadoPago supported currencies
  }

  getSupportedPaymentMethods(): PaymentMethod[] {
    return ['credit_card', 'debit_card', 'bank_transfer', 'digital_wallet', 'cash'];
  }

  async healthCheck(): Promise<boolean> {
    if (!this.isConfigured()) {
      return false;
    }

    try {
      // Simple health check - try to create a minimal preference
      const testItems = [{
        id: 'health-check',
        title: 'Health Check',
        quantity: 1,
        unit_price: 1
      }];

      await createPaymentPreference(testItems, { test: true });
      return true;

    } catch (error) {
  log.error('MercadoPago health check failed', { error, module: 'payment', provider: 'mercadopago' });
      return false;
    }
  }

  // Helper methods
  private mapMercadoPagoStatus(mpStatus: string): PaymentStatus {
    const statusMap: Record<string, PaymentStatus> = {
      'pending': 'pending',
      'approved': 'approved',
      'authorized': 'authorized',
      'in_process': 'in_process',
      'in_mediation': 'in_process',
      'rejected': 'rejected',
      'cancelled': 'cancelled',
      'refunded': 'refunded',
      'charged_back': 'refunded'
    };

    return statusMap[mpStatus] || 'pending';
  }

  private mapPaymentMethod(mpMethod: string): PaymentMethod {
    if (mpMethod?.includes('visa') || mpMethod?.includes('master') || mpMethod?.includes('amex')) {
      return 'credit_card';
    }
    if (mpMethod?.includes('debit')) {
      return 'debit_card';
    }
    if (mpMethod?.includes('transfer') || mpMethod?.includes('bank')) {
      return 'bank_transfer';
    }
    if (mpMethod?.includes('wallet') || mpMethod?.includes('digital')) {
      return 'digital_wallet';
    }
    if (mpMethod?.includes('cash') || mpMethod?.includes('efectivo')) {
      return 'cash';
    }
    return 'other';
  }

  private createErrorResponse<T>(code: string, message: string, originalError?: any): PaymentResponse<T> {
    const error: PaymentError = {
      code,
      message,
      provider_error: originalError
    };

    return {
      success: false,
      data: null,
      error
    };
  }
}
