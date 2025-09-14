/**
 * Mock Payment Provider
 * For testing and development purposes
 */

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
  PaymentMethod
} from '../interfaces/payment.interface';

export class MockPaymentProvider implements IPaymentProvider {
  private config: PaymentConfig | null = null;
  private configured = false;
  private mockPayments: Map<string, any> = new Map();
  private mockRefunds: Map<string, any> = new Map();

  async configure(config: PaymentConfig): Promise<void> {
    if (config.provider !== 'mock') {
      throw new Error('Invalid provider for MockPaymentProvider');
    }

    this.config = config;
    this.configured = true;
  }

  isConfigured(): boolean {
    return this.configured;
  }

  async createPaymentIntent(data: PaymentIntentData): Promise<PaymentResponse<PaymentIntent>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        error: { code: 'NOT_CONFIGURED', message: 'Provider not configured' }
      };
    }

    // Simulate network delay
    const delay = this.config?.options?.delay || 1000;
    await this.sleep(delay);

    // Check if we should simulate failure
    const alwaysSucceed = this.config?.options?.alwaysSucceed !== false;
    const shouldFail = !alwaysSucceed && Math.random() < 0.1; // 10% failure rate

    if (shouldFail) {
      return {
        success: false,
        data: null,
        error: {
          code: 'MOCK_PAYMENT_FAILED',
          message: 'Simulated payment failure'
        }
      };
    }

    // Generate mock payment intent
    const paymentId = `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const total = data.items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

    const paymentIntent: PaymentIntent = {
      id: paymentId,
      init_point: `https://mock-payment.example.com/checkout/${paymentId}`,
      sandbox_init_point: `https://mock-payment-sandbox.example.com/checkout/${paymentId}`,
      external_reference: data.external_reference,
      status: 'pending',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
    };

    // Store mock payment data
    this.mockPayments.set(paymentId, {
      ...paymentIntent,
      items: data.items,
      total_amount: total,
      payer: data.payer,
      metadata: data.metadata
    });

    return {
      success: true,
      data: paymentIntent,
      provider_data: {
        mock: true,
        total_amount: total,
        items_count: data.items.length
      }
    };
  }

  async verifyPayment(paymentId: string): Promise<PaymentResponse<PaymentVerification>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        error: { code: 'NOT_CONFIGURED', message: 'Provider not configured' }
      };
    }

    // Simulate network delay
    await this.sleep(500);

    const mockPayment = this.mockPayments.get(paymentId);
    if (!mockPayment) {
      return {
        success: false,
        data: null,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: `Payment ${paymentId} not found`
        }
      };
    }

    // Simulate payment progression
    const now = new Date();
    const created = new Date(mockPayment.created_at);
    const minutesSinceCreated = (now.getTime() - created.getTime()) / (1000 * 60);

    let status: PaymentStatus = 'pending';
    if (minutesSinceCreated > 5) {
      // After 5 minutes, simulate approval (90% success rate)
      status = Math.random() < 0.9 ? 'approved' : 'rejected';
    } else if (minutesSinceCreated > 2) {
      status = 'in_process';
    }

    const verification: PaymentVerification = {
      id: paymentId,
      status,
      status_detail: status === 'approved' ? 'accredited' : 
                    status === 'rejected' ? 'cc_rejected_high_risk' : 'pending_contingency',
      amount: mockPayment.total_amount,
      currency: 'ARS',
      payment_method: 'credit_card',
      external_reference: mockPayment.external_reference,
      payer_email: mockPayment.payer?.email || 'test@example.com',
      transaction_id: paymentId,
      created_at: mockPayment.created_at,
      updated_at: now.toISOString(),
      metadata: {
        mock: true,
        simulation_minutes: minutesSinceCreated
      }
    };

    // Update stored payment status
    this.mockPayments.set(paymentId, {
      ...mockPayment,
      status,
      updated_at: now.toISOString()
    });

    return {
      success: true,
      data: verification,
      provider_data: mockPayment
    };
  }

  async refundPayment(request: RefundRequest): Promise<PaymentResponse<RefundResult>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        error: { code: 'NOT_CONFIGURED', message: 'Provider not configured' }
      };
    }

    // Simulate network delay
    await this.sleep(1000);

    const mockPayment = this.mockPayments.get(request.payment_id);
    if (!mockPayment) {
      return {
        success: false,
        data: null,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: `Payment ${request.payment_id} not found`
        }
      };
    }

    if (mockPayment.status !== 'approved') {
      return {
        success: false,
        data: null,
        error: {
          code: 'PAYMENT_NOT_REFUNDABLE',
          message: 'Payment is not in a refundable state'
        }
      };
    }

    const refundId = `refund_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const refundAmount = request.amount || mockPayment.total_amount;

    const refund: RefundResult = {
      id: refundId,
      payment_id: request.payment_id,
      amount: refundAmount,
      status: 'approved', // Mock always succeeds
      created_at: new Date().toISOString(),
      reason: request.reason
    };

    // Store mock refund
    this.mockRefunds.set(refundId, refund);

    // Update payment status
    this.mockPayments.set(request.payment_id, {
      ...mockPayment,
      status: 'refunded',
      updated_at: new Date().toISOString()
    });

    return {
      success: true,
      data: refund,
      provider_data: { mock: true }
    };
  }

  async getRefund(refundId: string): Promise<PaymentResponse<RefundResult>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        error: { code: 'NOT_CONFIGURED', message: 'Provider not configured' }
      };
    }

    await this.sleep(300);

    const refund = this.mockRefunds.get(refundId);
    if (!refund) {
      return {
        success: false,
        data: null,
        error: {
          code: 'REFUND_NOT_FOUND',
          message: `Refund ${refundId} not found`
        }
      };
    }

    return {
      success: true,
      data: refund,
      provider_data: { mock: true }
    };
  }

  verifyWebhookSignature(_payload: string, _signature: string): boolean {
    void _payload; void _signature; // mark as used
    // Mock always considers signature valid
    return true;
  }

  async processWebhook(_payload: WebhookPayload): Promise<WebhookResult> {
    void _payload; // mark as used
    // Mock webhook processing
    await this.sleep(100);

    return {
      processed: true,
  payment_id: _payload.data?.id,
      action_taken: 'mock_webhook_processed'
    };
  }

  getProvider(): PaymentProvider {
    return 'mock';
  }

  getSupportedCurrencies(): Currency[] {
    return ['ARS', 'USD', 'EUR'];
  }

  getSupportedPaymentMethods(): PaymentMethod[] {
    return ['credit_card', 'debit_card', 'bank_transfer'];
  }

  async healthCheck(): Promise<boolean> {
    return this.isConfigured();
  }

  // Testing utilities
  getMockPayment(paymentId: string) {
    return this.mockPayments.get(paymentId);
  }

  getMockRefund(refundId: string) {
    return this.mockRefunds.get(refundId);
  }

  getAllMockPayments() {
    return Array.from(this.mockPayments.values());
  }

  clearMockData() {
    this.mockPayments.clear();
    this.mockRefunds.clear();
  }

  // Helper to simulate payment status changes
  setPaymentStatus(paymentId: string, status: PaymentStatus) {
    const payment = this.mockPayments.get(paymentId);
    if (payment) {
      this.mockPayments.set(paymentId, {
        ...payment,
        status,
        updated_at: new Date().toISOString()
      });
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
