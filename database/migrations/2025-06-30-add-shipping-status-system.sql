-- Migration: Add shipping status system to orders
-- Date: 2025-06-30
-- Description: Adds shipping_status enum and related fields for order shipping management

-- 1. Create shipping status enum
CREATE TYPE shipping_status_enum AS ENUM (
    'pending_payment',
    'paid', 
    'preparing',
    'dispatched',
    'shipped'
);

-- 2. Add new columns to orders table
ALTER TABLE orders 
ADD COLUMN shipping_status shipping_status_enum DEFAULT 'pending_payment',
ADD COLUMN dispatched_at TIMESTAMPTZ,
ADD COLUMN shipping_address_json JSONB;

-- 3. Update existing orders based on their current status
UPDATE orders 
SET shipping_status = CASE 
    WHEN payment_status = 'pending' THEN 'pending_payment'::shipping_status_enum
    WHEN payment_status = 'completed' AND shipped_at IS NULL THEN 'paid'::shipping_status_enum
    WHEN shipped_at IS NOT NULL THEN 'shipped'::shipping_status_enum
    ELSE 'pending_payment'::shipping_status_enum
END;

-- 4. Add indexes for better performance
CREATE INDEX idx_orders_shipping_status ON orders(shipping_status);
CREATE INDEX idx_orders_dispatched_at ON orders(dispatched_at) WHERE dispatched_at IS NOT NULL;

-- 5. Add comments for documentation
COMMENT ON COLUMN orders.shipping_status IS 'Current shipping status of the order';
COMMENT ON COLUMN orders.dispatched_at IS 'Timestamp when order was dispatched to Andreani';
COMMENT ON COLUMN orders.shipping_address_json IS 'Complete shipping address in JSON format';

-- Note: This migration leverages existing fields:
-- - tracking_number (for Andreani tracking code)
-- - shipped_at (when marked as shipped)
-- - notes (customer notes)
-- - shipping_address_id (reference to addresses table)
