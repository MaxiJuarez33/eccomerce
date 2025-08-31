// Types for shipping management system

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

export interface OrderShipping {
  id: number;
  order_number: string;
  shipping_status: ShippingStatus;
  tracking_number?: string;
  dispatched_at?: Date;
  shipped_at?: Date;
  shipping_address_json?: ShippingAddress;
  customer_message?: string;
  internal_notes?: string;
  
  // Related data that might be included in queries
  user_id?: number;
  customer_email?: string;
  total_amount?: number;
  shipping_cost?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface ShippingStatusHistory {
  id: number;
  order_id: number;
  from_status: ShippingStatus | null;
  to_status: ShippingStatus;
  changed_by: number; // user_id of admin who made the change
  changed_at: Date;
  notes?: string;
}

export interface AndraniTrackingInfo {
  tracking_number: string;
  url: string;
  status?: string;
  estimated_delivery?: Date;
}

export interface ShippingCostCalculation {
  zone: string;
  base_cost: number;
  weight_cost: number;
  dimension_cost: number;
  total_cost: number;
  free_shipping_threshold: number;
  is_free_shipping: boolean;
}
