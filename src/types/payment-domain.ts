// Domain-focused payment & webhook types (DB-facing + controller contracts)
import { PaymentStatus as ProviderPaymentStatus, PaymentMethod, Currency, PaymentProvider, PaymentVerification } from '../interfaces/payment.interface';

// Re-export selected enums/types under a cohesive domain naming if needed
export type PaymentStatus = ProviderPaymentStatus;

// Row shape of `payments` table (adjust field types if DB differs)
export interface PaymentDBRecord {
  id: number;
  order_id: number;
  amount: string | number; // Supabase may deliver numeric as string
  status: PaymentStatus | string; // fallback to string for unexpected states
  payment_method?: string | null;
  provider: PaymentProvider;
  external_id?: string | null;
  payment_data?: unknown | null; // raw provider payload snapshot
  created_at: string;
  updated_at?: string | null;
}

// Basic refund record placeholder (enable future persistence)
export interface PaymentRefundDBRecord {
  id?: number;
  payment_id: number | string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  provider?: PaymentProvider;
  reason?: string;
  created_at?: string;
  updated_at?: string;
}

// Request body for creating a payment intent via abstraction
export interface PaymentInitRequest {
  order_id: number | string;
}

// Normalized webhook event accepted by controller after initial shape detection
export interface UnifiedWebhookEvent {
  provider: PaymentProvider;
  rawBody: any; // raw for signature check
  normalized: {
    type: string;
    id: string;
    original: any; // provider-native structure
  };
  received_at: string;
  signature?: string;
  headers: Record<string, string | string[] | undefined>;
}

// Result after internal webhook processing
export interface WebhookProcessResult {
  processed: boolean;
  reason?: string;
  payment_id?: string;
  order_id?: string;
  status_before?: PaymentStatus | string;
  status_after?: PaymentStatus | string;
}

// Provider verification output (normalization layer)
// Normalized provider verification result (extends base provider shape to retain metadata & transaction fields)
export interface ProviderVerificationResult extends Omit<PaymentVerification, 'payment_method' | 'currency' | 'status'> {
  status: PaymentStatus | string;
  payment_method: PaymentMethod | string;
  currency: Currency | string;
  raw: unknown; // full provider object for auditing
}

// Refund reason canonical list (mirrors provider but centralized)
export type RefundReason =
  | 'duplicate'
  | 'fraudulent'
  | 'requested_by_customer'
  | 'other';

export interface RefundRequestBody {
  amount?: number | string; // allow string from JSON bodies then coerce
  reason?: RefundReason | string; // accept free-form, map later
}

// Discriminated union for future multi-provider webhook normalization
export type NormalizedProviderWebhook =
  | { provider: 'mercadopago'; type: string; id: string; original: any }
  | { provider: Exclude<PaymentProvider, 'mercadopago'>; type: string; id: string; original: any };
