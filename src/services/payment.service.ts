/**
 * Payment Service - High-level payment operations using the provider abstraction
 */

import { 
  IPaymentProvider, 
  PaymentConfig,
  PaymentIntentData,
  PaymentResponse,
  PaymentIntent,
  PaymentVerification,
  RefundRequest,
  RefundResult,
  PaymentProvider
} from '../interfaces/payment.interface';
import { PaymentFactory } from '../payment/payment.factory';

export class PaymentService {
  private provider: IPaymentProvider | null = null;
  private config: PaymentConfig | null = null;

  /**
   * Initialize the payment service with a provider
   */
  async initialize(config?: PaymentConfig): Promise<void> {
    this.config = config || PaymentFactory.getPaymentConfig();
    this.provider = await PaymentFactory.createProvider(this.config);
  }

  /**
   * Get the current provider instance
   */
  getProvider(): IPaymentProvider {
    if (!this.provider) {
      throw new Error('Payment service not initialized. Call initialize() first.');
    }
    return this.provider;
  }

  /**
   * Create a payment intent from order data
   */
  async createPaymentFromOrder(order: any): Promise<PaymentResponse<PaymentIntent>> {
    const provider = this.getProvider();

    // Convert order to payment intent data
    const paymentData: PaymentIntentData = {
      items: this.convertOrderItemsToPaymentItems(order),
      external_reference: order.id?.toString(),
      metadata: {
        order_id: order.id,
        user_id: order.user_id,
        total_amount: order.total_amount,
        created_at: order.created_at
      },
      payer: {
        email: order.user_email,
        name: order.shipping_address?.name,
        phone: order.shipping_address?.phone
      }
    };

    return await provider.createPaymentIntent(paymentData);
  }

  /**
   * Verify a payment status
   */
  async verifyPayment(paymentId: string): Promise<PaymentResponse<PaymentVerification>> {
    const provider = this.getProvider();
    return await provider.verifyPayment(paymentId);
  }

  /**
   * Process a refund
   */
  async refundPayment(request: RefundRequest): Promise<PaymentResponse<RefundResult>> {
    const provider = this.getProvider();
    return await provider.refundPayment(request);
  }

  /**
   * Get refund details
   */
  async getRefund(refundId: string): Promise<PaymentResponse<RefundResult>> {
    const provider = this.getProvider();
    return await provider.getRefund(refundId);
  }

  /**
   * Process webhook from payment provider
   */
  async processWebhook(payload: any, signature?: string): Promise<any> {
    const provider = this.getProvider();

    // Verify signature if provided
    if (signature && !provider.verifyWebhookSignature(JSON.stringify(payload), signature)) {
      throw new Error('Invalid webhook signature');
    }

    return await provider.processWebhook(payload);
  }

  /**
   * Get provider information
   */
  getProviderInfo() {
    const provider = this.getProvider();
    return {
      name: provider.getProvider(),
      supportedCurrencies: provider.getSupportedCurrencies(),
      supportedPaymentMethods: provider.getSupportedPaymentMethods()
    };
  }

  /**
   * Health check for the payment provider
   */
  async healthCheck(): Promise<boolean> {
    const provider = this.getProvider();
    return await provider.healthCheck();
  }

  /**
   * Switch to a different provider
   */
  async switchProvider(newProvider: PaymentProvider): Promise<void> {
    if (!this.config) {
      throw new Error('No configuration available');
    }

    const newConfig = { ...this.config, provider: newProvider };
    await this.initialize(newConfig);
  }

  /**
   * Convert order items to payment items format
   */
  private convertOrderItemsToPaymentItems(order: any): any[] {
    const items = [];

    // Add products
    if (order.items && Array.isArray(order.items)) {
      for (const orderItem of order.items) {
        // Handle multiple quantities - can be individual items or grouped
        if (orderItem.quantity > 1) {
          // Option 1: Add as single item with quantity (standard approach)
          items.push({
            id: orderItem.product_id?.toString() || orderItem.id?.toString(),
            title: orderItem.product_name || orderItem.name || 'Product',
            description: orderItem.product_description || orderItem.description,
            quantity: orderItem.quantity,
            unit_price: parseFloat(orderItem.unit_price || orderItem.price || '0'),
            picture_url: orderItem.product_image || orderItem.image_url
          });
        } else {
          // Single item
          items.push({
            id: orderItem.product_id?.toString() || orderItem.id?.toString(),
            title: orderItem.product_name || orderItem.name || 'Product',
            description: orderItem.product_description || orderItem.description,
            quantity: 1,
            unit_price: parseFloat(orderItem.unit_price || orderItem.price || '0'),
            picture_url: orderItem.product_image || orderItem.image_url
          });
        }
      }
    }

    // Add shipping as separate item if present
    const shippingAmount = parseFloat(order.shipping_amount || order.shipping_cost || '0');
    if (shippingAmount >= 0) { // Include even if 0 to show "FREE SHIPPING"
      items.push({
        id: 'shipping',
        title: shippingAmount > 0 ? `Envío: $${shippingAmount}` : 'Envío: GRATUITO',
        description: 'Costo de envío del pedido',
        quantity: 1,
        unit_price: shippingAmount
      });
    }

    return items;
  }

  /**
   * Validate that total matches order amount
   */
  validatePaymentTotal(order: any, paymentItems: any[]): boolean {
    const itemsTotal = paymentItems.reduce((sum, item) => {
      return sum + (item.unit_price * item.quantity);
    }, 0);

    const orderTotal = parseFloat(order.total_amount || '0');
    const tolerance = 0.01; // Allow 1 cent difference for rounding

    return Math.abs(itemsTotal - orderTotal) <= tolerance;
  }

  /**
   * Create a test payment (useful for development)
   */
  async createTestPayment(amount: number = 100): Promise<PaymentResponse<PaymentIntent>> {
    const testData: PaymentIntentData = {
      items: [{
        id: 'test-item',
        title: 'Test Product',
        description: 'This is a test payment',
        quantity: 1,
        unit_price: amount
      }],
      external_reference: `test_${Date.now()}`,
      metadata: {
        test: true,
        created_at: new Date().toISOString()
      },
      payer: {
        email: 'test@example.com',
        name: 'Test User'
      }
    };

    return await this.getProvider().createPaymentIntent(testData);
  }
}

// Singleton instance for global use
export const paymentService = new PaymentService();
