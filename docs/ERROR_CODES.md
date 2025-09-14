# Error Codes Reference

Centralized list of standardized API error codes exposed by the backend. Each error response conforms to schema `StandardError`:

```
{
  "success": false,
  "error": { "code": "<ERROR_CODE>", "message": "Human readable message", "details": { /* optional */ } }
}
```

## Auth

- AUTH_INVALID_CREDENTIALS: Invalid credentials
- AUTH_TOKEN_EXPIRED: Authentication token expired
- AUTH_REQUIRED: Authentication required
- AUTH_INVALID_TOKEN: Invalid or malformed token
- TOKEN_MISSING: Access token required
- USER_NOT_FOUND: User not found

## Validation / Request

- VALIDATION_ERROR: Validation error
- INVALID_JSON: Invalid JSON body
- BAD_REQUEST: Bad request
- INVALID_REQUEST_FORMAT: Invalid request format
- MISSING_REQUIRED_FIELDS: Missing required fields
- INVALID_FIELD_VALUES: Invalid field values

## Permissions

- FORBIDDEN: Forbidden
- INSUFFICIENT_PERMISSIONS: Insufficient permissions
- ADMIN_REQUIRED: Admin access required
- UNAUTHORIZED: Unauthorized

## Resources / Generic

- NOT_FOUND: Resource not found
- DUPLICATE_RESOURCE: Duplicate resource
- INVALID_REFERENCE: Invalid reference
- MISSING_REQUIRED_FIELD: Missing required field

## Orders / Payments / Shipping

- ORDER_NOT_FOUND: Order not found
- INVALID_ORDER_STATE: Invalid order state
- INVALID_STATUS_TRANSITION: Invalid status transition
- ORDER_ALREADY_CANCELLED: Order already cancelled
- CANNOT_CANCEL_DELIVERED: Cannot cancel delivered order
- PAYMENT_NOT_FOUND: Payment not found
- INVALID_PAYMENT_STATE: Invalid payment state
- PAYMENT_SIGNATURE_INVALID: Invalid payment signature
- UNSUPPORTED_PROVIDER: Unsupported payment provider
- PAYMENT_CREATION_FAILED: Payment creation failed
- PAYMENT_VERIFICATION_FAILED: Payment verification failed
- REFUND_PROCESSING_FAILED: Refund processing failed

## Wishlist / Products

- WISHLIST_DUPLICATE_ITEM: Product already in wishlist
- PRODUCT_NOT_FOUND_OR_INACTIVE: Product not found or inactive
- WISHLIST_ADD_ERROR: Error adding product to wishlist
- WISHLIST_ITEM_NOT_FOUND: Wishlist item not found
- WISHLIST_REMOVE_ERROR: Error removing wishlist item
- WISHLIST_CLEAR_ERROR: Error clearing wishlist
- CATEGORY_IN_USE: Category currently in use
- SKU_EXISTS: Product with this SKU already exists
- PRODUCT_NOT_FOUND: Product not found

## System / Infra

- DATABASE_CONNECTION_ERROR: Database connection error
- REQUEST_TIMEOUT: Request timeout
- INTERNAL_ERROR: Internal server error
- UNKNOWN_ERROR: Unknown error

## Usage Guidance

- Use the most specific error code available.
- Prefer domain-specific codes over generic ones when applicable.
- Add new codes only when they represent a distinct actionable condition.

## Extending

Add the enum member in `src/types/error-codes.ts` and map it in `ERROR_CODE_MAP`. Keep messages concise and consistent.
