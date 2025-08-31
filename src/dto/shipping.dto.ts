// Shipping-related DTOs for order management

export type ShippingStatus = 
  | 'pending_payment'
  | 'paid'
  | 'preparing'
  | 'dispatched'
  | 'shipped';

export interface ShippingAddress {
  street: string;
  number: string;
  floor?: string;
  apartment?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  neighborhood?: string;
  reference?: string;
}

export interface UpdateShippingStatusDTO {
  orderId: number;
  shipping_status: ShippingStatus;
  tracking_number?: string;
  dispatched_at?: Date;
  shipping_address_json?: ShippingAddress;
  internal_notes?: string;
}

export interface OrderShippingInfoDTO {
  id: number;
  order_number: string;
  shipping_status: ShippingStatus;
  tracking_number?: string;
  dispatched_at?: Date;
  shipped_at?: Date;
  shipping_address_json?: ShippingAddress;
  customer_message?: string;
  internal_notes?: string;
  created_at: Date;
  updated_at: Date;
  
  // Customer info
  customer_email?: string;
  customer_name?: string;
  
  // Order totals
  total_amount: number;
  shipping_cost: number;
  
  // Items summary
  items_count?: number;
  items_summary?: string;
}

export interface ShippingStatusTransitionDTO {
  from_status: ShippingStatus;
  to_status: ShippingStatus;
  is_valid: boolean;
  requires_tracking?: boolean;
  requires_address?: boolean;
}

export interface OrdersByShippingStatusDTO {
  pending_payment: number;
  paid: number;
  preparing: number;
  dispatched: number;
  shipped: number;
  total: number;
}

export interface ShippingDashboardDTO {
  orders_by_status: OrdersByShippingStatusDTO;
  orders_to_prepare: OrderShippingInfoDTO[];
  orders_to_dispatch: OrderShippingInfoDTO[];
  recent_shipments: OrderShippingInfoDTO[];
}
