// Shared domain model types (Pass 1 minimal)
// These replace pervasive 'any' usages in repositories/controllers progressively.

export interface CategoryBase {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  parent_id?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface ProductBase {
  id: string | number; // Supabase may return number; unify for now
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  stock_quantity: number;
  sku?: string | null;
  category_id?: number | null;
  is_active: boolean;
  power?: string | null;
  image_folder?: string | null;
  created_at?: string;
  updated_at?: string;
  categories?: { name: string } | null; // simple joined projection
}

// Generic API pagination response shape aligned with existing controllers meta usage
export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  message?: string;
}

export function buildPaginatedResponse<T>(params: {
  data: T[];
  total: number;
  page: number;
  limit: number;
  message?: string;
}): PaginatedResponse<T> {
  const { data, total, page, limit, message } = params;
  return {
    success: true,
    data,
    meta: {
      total,
      page,
      limit,
      pages: Math.ceil(total / (limit || 1))
    },
    ...(message ? { message } : {})
  };
}

// Single entity success response helper
export interface SingleResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export function buildSingleResponse<T>(data: T, message?: string): SingleResponse<T> {
  return { success: true, data, ...(message ? { message } : {}) };
}

export interface OrderItemBase {
  id: string | number;
  product_id: string | number;
  quantity: number;
  unit_price: number;
  total: number;
}

export type OrderStatusType =
  | 'pending'
  | 'payment_pending'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type ShippingStatusType =
  | 'pending_payment'
  | 'paid'
  | 'preparing'
  | 'dispatched'
  | 'shipped';

export interface OrderBase {
  id: string | number;
  status: OrderStatusType;
  user_id: string | number;
  total: number;
  items?: OrderItemBase[];
  shipping_amount?: number | null;
  shipping_threshold?: number | null;
  shipping_status?: ShippingStatusType;
  shipping_method?: string | null;
  shipping_address_json?: Record<string, unknown> | null;
  tracking_number?: string | null;
  estimated_delivery?: string | null; // ISO timestamp
  cancellation_reason?: string | null;
  customer_message?: string | null;
  notes?: string | null;
  internal_notes?: string | null;
  confirmed_at?: string | null;
  processing_at?: string | null;
  dispatched_at?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
}
