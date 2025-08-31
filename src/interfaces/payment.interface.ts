/**
 * Payment Interface - Abstraction layer for payment operations
 * Supports multiple payment providers (MercadoPago, Stripe, PayPal, etc.)
 */

// Payment provider types
export type PaymentProvider = 'mercadopago' | 'stripe' | 'paypal' | 'mock';

// Payment method types
export type PaymentMethod = 'credit_card' | 'debit_card' | 'bank_transfer' | 'digital_wallet' | 'cash' | 'other';

// Payment status types
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded' | 'in_process' | 'authorized';

// Currency types
export type Currency = 'ARS' | 'USD' | 'EUR' | 'BRL' | 'MXN';

// Payment configuration
export interface PaymentConfig {
  provider: PaymentProvider;
  // Common fields
  environment?: 'sandbox' | 'production';
  currency?: Currency;
  // MercadoPago specific
  mercadopagoAccessToken?: string;
  mercadopagoPublicKey?: string;
  // Stripe specific
  stripeSecretKey?: string;
  stripePublishableKey?: string;
  stripeWebhookSecret?: string;
  // PayPal specific
  paypalClientId?: string;
  paypalClientSecret?: string;
  // URLs
  successUrl?: string;
  failureUrl?: string;
  pendingUrl?: string;
  webhookUrl?: string;
  // Additional provider-specific options
  options?: Record<string, any>;
}

// Payment item for checkout
export interface PaymentItem {
  id: string;
  title: string;
  description?: string;
  quantity: number;
  unit_price: number;
  picture_url?: string;
  category_id?: string;
}

// Payment preference/intent data
export interface PaymentIntentData {
  items: PaymentItem[];
  payer?: {
    name?: string;
    surname?: string;
    email?: string;
    phone?: string;
    identification?: {
      type: string;
      number: string;
    };
    address?: {
      street_name?: string;
      street_number?: string;
      zip_code?: string;
    };
  };
  external_reference?: string;
  metadata?: Record<string, any>;
  expiration_date?: string;
  auto_return?: 'approved' | 'all';
  payment_methods?: {
    excluded_payment_methods?: Array<{ id: string }>;
    excluded_payment_types?: Array<{ id: string }>;
    installments?: number;
  };
}

// Payment response structure
export interface PaymentResponse<T = any> {
  success: boolean;
  data: T | null;
  error?: PaymentError | null;
  provider_data?: any; // Raw provider response
}

// Payment error structure
export interface PaymentError {
  code: string;
  message: string;
  details?: string;
  provider_error?: any;
}

// Payment intent result
export interface PaymentIntent {
  id: string;
  init_point: string; // Checkout URL
  sandbox_init_point?: string;
  external_reference?: string;
  status: PaymentStatus;
  created_at: string;
  expires_at?: string;
}

// Payment verification result
export interface PaymentVerification {
  id: string;
  status: PaymentStatus;
  status_detail?: string;
  amount: number;
  currency: Currency;
  payment_method: PaymentMethod;
  external_reference?: string;
  payer_email?: string;
  transaction_id?: string;
  created_at: string;
  updated_at?: string;
  metadata?: Record<string, any>;
}

// Refund request data
export interface RefundRequest {
  payment_id: string;
  amount?: number; // If not provided, full refund
  reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer' | 'other';
  metadata?: Record<string, any>;
}

// Refund result
export interface RefundResult {
  id: string;
  payment_id: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reason?: string;
}

// Webhook payload (generic structure)
export interface WebhookPayload {
  id?: string;
  live_mode?: boolean;
  type: string;
  date_created?: string;
  application_id?: string;
  user_id?: string;
  version?: string;
  api_version?: string;
  action: string;
  data: {
    id: string;
    [key: string]: any;
  };
}

// Webhook processing result
export interface WebhookResult {
  processed: boolean;
  payment_id?: string;
  order_id?: string;
  action_taken?: string;
  error?: string;
}

// Base payment provider interface
export interface IPaymentProvider {
  // Configuration
  configure(config: PaymentConfig): Promise<void>;
  isConfigured(): boolean;
  
  // Payment operations
  createPaymentIntent(data: PaymentIntentData): Promise<PaymentResponse<PaymentIntent>>;
  verifyPayment(paymentId: string): Promise<PaymentResponse<PaymentVerification>>;
  
  // Refund operations
  refundPayment(request: RefundRequest): Promise<PaymentResponse<RefundResult>>;
  getRefund(refundId: string): Promise<PaymentResponse<RefundResult>>;
  
  // Webhook handling
  verifyWebhookSignature(payload: string, signature: string): boolean;
  processWebhook(payload: WebhookPayload): Promise<WebhookResult>;
  
  // Utility methods
  getProvider(): PaymentProvider;
  getSupportedCurrencies(): Currency[];
  getSupportedPaymentMethods(): PaymentMethod[];
  
  // Health check
  healthCheck(): Promise<boolean>;
}

// Advanced payment provider interface (for providers with extra features)
export interface IAdvancedPaymentProvider extends IPaymentProvider {
  // Subscription support
  createSubscription?(data: any): Promise<PaymentResponse<any>>;
  cancelSubscription?(subscriptionId: string): Promise<PaymentResponse<any>>;
  
  // Marketplace support
  createMarketplacePayment?(data: any): Promise<PaymentResponse<any>>;
  
  // Pre-approval/authorization
  createPreApproval?(data: any): Promise<PaymentResponse<any>>;
  
  // Payment method management
  savePaymentMethod?(data: any): Promise<PaymentResponse<any>>;
  getCustomerPaymentMethods?(customerId: string): Promise<PaymentResponse<any[]>>;
}

// Payment analytics interface
export interface IPaymentAnalytics {
  // Revenue metrics
  getTotalRevenue(period: { from: Date; to: Date }): Promise<number>;
  getRevenueByProvider(period: { from: Date; to: Date }): Promise<Record<PaymentProvider, number>>;
  
  // Transaction metrics
  getTransactionCount(period: { from: Date; to: Date }): Promise<number>;
  getSuccessRate(period: { from: Date; to: Date }): Promise<number>;
  
  // Payment method analysis
  getPaymentMethodBreakdown(period: { from: Date; to: Date }): Promise<Record<PaymentMethod, number>>;
  
  // Failed payment analysis
  getFailureReasons(period: { from: Date; to: Date }): Promise<Array<{ reason: string; count: number }>>;
}
