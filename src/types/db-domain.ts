// DB Row Types (derived from supabase-schema.sql) - Workstream 5

export interface DbUserRow {
  id: number;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbAddressRow {
  id: number;
  user_id: number;
  name?: string | null;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  phone?: string | null;
  special_instructions?: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbCategoryRow {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  parent_id?: number | null;
  created_at: string;
  updated_at: string;
}

export interface DbProductRow {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  price: string; // decimal as string from Supabase
  stock_quantity: number;
  sku?: string | null;
  category_id?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // optional joined category
  categories?: { name: string } | null;
  image_folder?: string | null; // added if later migration included
  power?: string | number | null; // for extended product variant if present
}

export interface DbOrderRow {
  id: number;
  user_id: number;
  order_number: string;
  status: string;
  subtotal: string;
  total_amount: string;
  shipping_threshold: string | null;
  shipping_cost: string | null;
  shipping_address_id: number;
  billing_address_id?: number | null;
  payment_method?: string | null;
  payment_intent_id?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbOrderItemRow {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price_at_time: string; // DECIMAL
  created_at: string;
  // optional product join
  products?: { id: number; name: string; price?: string | null; image_folder?: string | null; sku?: string | null };
}

export interface DbPaymentRow {
  id: number;
  order_id: number;
  amount: string;
  provider: string;
  status: string;
  payment_id?: string | null;
  payment_method?: string | null;
  created_at: string;
  updated_at: string;
}

// Helper mapped / enriched shapes
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
