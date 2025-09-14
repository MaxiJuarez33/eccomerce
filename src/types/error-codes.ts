export enum ErrorCode {
  // Auth
  AUTH_INVALID_CREDENTIALS = 'AUTH_INVALID_CREDENTIALS',
  AUTH_TOKEN_EXPIRED = 'AUTH_TOKEN_EXPIRED',
  AUTH_REQUIRED = 'AUTH_REQUIRED',
  AUTH_INVALID_TOKEN = 'AUTH_INVALID_TOKEN',
  TOKEN_MISSING = 'TOKEN_MISSING',
  USER_NOT_FOUND = 'USER_NOT_FOUND',

  // General validation
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_JSON = 'INVALID_JSON',
  BAD_REQUEST = 'BAD_REQUEST',
  INVALID_REQUEST_FORMAT = 'INVALID_REQUEST_FORMAT',
  MISSING_REQUIRED_FIELDS = 'MISSING_REQUIRED_FIELDS',
  INVALID_FIELD_VALUES = 'INVALID_FIELD_VALUES',
  QUERY_VALIDATION_ERROR = 'QUERY_VALIDATION_ERROR',
  PARAM_VALIDATION_ERROR = 'PARAM_VALIDATION_ERROR',

  // Permissions
  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  ADMIN_REQUIRED = 'ADMIN_REQUIRED',
  UNAUTHORIZED = 'UNAUTHORIZED',

  // Resources
  NOT_FOUND = 'NOT_FOUND',
  DUPLICATE_RESOURCE = 'DUPLICATE_RESOURCE',
  INVALID_REFERENCE = 'INVALID_REFERENCE',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',

  // Orders / Payments / Shipping
  ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
  INVALID_ORDER_STATE = 'INVALID_ORDER_STATE',
  INVALID_STATUS_TRANSITION = 'INVALID_STATUS_TRANSITION',
  ORDER_ALREADY_CANCELLED = 'ORDER_ALREADY_CANCELLED',
  CANNOT_CANCEL_DELIVERED = 'CANNOT_CANCEL_DELIVERED',
  PAYMENT_NOT_FOUND = 'PAYMENT_NOT_FOUND',
  INVALID_PAYMENT_STATE = 'INVALID_PAYMENT_STATE',
  PAYMENT_SIGNATURE_INVALID = 'PAYMENT_SIGNATURE_INVALID',
  UNSUPPORTED_PROVIDER = 'UNSUPPORTED_PROVIDER',

  // Wishlist / Products domain
  WISHLIST_DUPLICATE_ITEM = 'WISHLIST_DUPLICATE_ITEM',
  PRODUCT_NOT_FOUND_OR_INACTIVE = 'PRODUCT_NOT_FOUND_OR_INACTIVE',
  WISHLIST_ADD_ERROR = 'WISHLIST_ADD_ERROR',
  WISHLIST_ITEM_NOT_FOUND = 'WISHLIST_ITEM_NOT_FOUND',
  WISHLIST_REMOVE_ERROR = 'WISHLIST_REMOVE_ERROR',
  WISHLIST_CLEAR_ERROR = 'WISHLIST_CLEAR_ERROR',

  // Category / Product specific (extended)
  CATEGORY_IN_USE = 'CATEGORY_IN_USE',
  SKU_EXISTS = 'SKU_EXISTS',
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',

  // Payment extended
  PAYMENT_CREATION_FAILED = 'PAYMENT_CREATION_FAILED',
  PAYMENT_VERIFICATION_FAILED = 'PAYMENT_VERIFICATION_FAILED',
  REFUND_PROCESSING_FAILED = 'REFUND_PROCESSING_FAILED',

  // System / Infra
  DATABASE_CONNECTION_ERROR = 'DATABASE_CONNECTION_ERROR',
  REQUEST_TIMEOUT = 'REQUEST_TIMEOUT',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export interface ErrorCodeDefinition {
  httpStatus: number;
  message: string;
}

export const ERROR_CODE_MAP: Record<ErrorCode, ErrorCodeDefinition> = {
  [ErrorCode.AUTH_INVALID_CREDENTIALS]: { httpStatus: 401, message: 'Invalid credentials' },
  [ErrorCode.AUTH_TOKEN_EXPIRED]: { httpStatus: 401, message: 'Authentication token expired' },
  [ErrorCode.AUTH_REQUIRED]: { httpStatus: 401, message: 'Authentication required' },
  [ErrorCode.AUTH_INVALID_TOKEN]: { httpStatus: 401, message: 'Invalid or malformed token' },
  [ErrorCode.TOKEN_MISSING]: { httpStatus: 401, message: 'Access token required' },
  [ErrorCode.USER_NOT_FOUND]: { httpStatus: 401, message: 'User not found' },

  [ErrorCode.VALIDATION_ERROR]: { httpStatus: 400, message: 'Validation error' },
  [ErrorCode.INVALID_JSON]: { httpStatus: 400, message: 'Invalid JSON body' },
  [ErrorCode.BAD_REQUEST]: { httpStatus: 400, message: 'Bad request' },
  [ErrorCode.INVALID_REQUEST_FORMAT]: { httpStatus: 400, message: 'Invalid request format' },
  [ErrorCode.MISSING_REQUIRED_FIELDS]: { httpStatus: 400, message: 'Missing required fields' },
  [ErrorCode.INVALID_FIELD_VALUES]: { httpStatus: 400, message: 'Invalid field values' },
  [ErrorCode.QUERY_VALIDATION_ERROR]: { httpStatus: 400, message: 'Query validation error' },
  [ErrorCode.PARAM_VALIDATION_ERROR]: { httpStatus: 400, message: 'Parameter validation error' },

  [ErrorCode.FORBIDDEN]: { httpStatus: 403, message: 'Forbidden' },
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: { httpStatus: 403, message: 'Insufficient permissions' },
  [ErrorCode.ADMIN_REQUIRED]: { httpStatus: 403, message: 'Admin access required' },
  [ErrorCode.UNAUTHORIZED]: { httpStatus: 401, message: 'Unauthorized' },

  [ErrorCode.NOT_FOUND]: { httpStatus: 404, message: 'Resource not found' },
  [ErrorCode.DUPLICATE_RESOURCE]: { httpStatus: 409, message: 'Duplicate resource' },
  [ErrorCode.INVALID_REFERENCE]: { httpStatus: 400, message: 'Invalid reference' },
  [ErrorCode.MISSING_REQUIRED_FIELD]: { httpStatus: 400, message: 'Missing required field' },

  [ErrorCode.ORDER_NOT_FOUND]: { httpStatus: 404, message: 'Order not found' },
  [ErrorCode.INVALID_ORDER_STATE]: { httpStatus: 400, message: 'Invalid order state' },
  [ErrorCode.INVALID_STATUS_TRANSITION]: { httpStatus: 400, message: 'Invalid status transition' },
  [ErrorCode.ORDER_ALREADY_CANCELLED]: { httpStatus: 400, message: 'Order already cancelled' },
  [ErrorCode.CANNOT_CANCEL_DELIVERED]: { httpStatus: 400, message: 'Cannot cancel delivered order' },
  [ErrorCode.PAYMENT_NOT_FOUND]: { httpStatus: 404, message: 'Payment not found' },
  [ErrorCode.INVALID_PAYMENT_STATE]: { httpStatus: 400, message: 'Invalid payment state' },
  [ErrorCode.PAYMENT_SIGNATURE_INVALID]: { httpStatus: 400, message: 'Invalid payment signature' },
  [ErrorCode.UNSUPPORTED_PROVIDER]: { httpStatus: 400, message: 'Unsupported payment provider' },

  [ErrorCode.WISHLIST_DUPLICATE_ITEM]: { httpStatus: 409, message: 'Product already in wishlist' },
  [ErrorCode.PRODUCT_NOT_FOUND_OR_INACTIVE]: { httpStatus: 404, message: 'Product not found or inactive' },
  [ErrorCode.WISHLIST_ADD_ERROR]: { httpStatus: 500, message: 'Error adding product to wishlist' },
  [ErrorCode.WISHLIST_ITEM_NOT_FOUND]: { httpStatus: 404, message: 'Wishlist item not found' },
  [ErrorCode.WISHLIST_REMOVE_ERROR]: { httpStatus: 500, message: 'Error removing wishlist item' },
  [ErrorCode.WISHLIST_CLEAR_ERROR]: { httpStatus: 500, message: 'Error clearing wishlist' },

  [ErrorCode.CATEGORY_IN_USE]: { httpStatus: 400, message: 'Category currently in use' },
  [ErrorCode.SKU_EXISTS]: { httpStatus: 409, message: 'Product with this SKU already exists' },
  [ErrorCode.PRODUCT_NOT_FOUND]: { httpStatus: 404, message: 'Product not found' },

  [ErrorCode.PAYMENT_CREATION_FAILED]: { httpStatus: 500, message: 'Payment creation failed' },
  [ErrorCode.PAYMENT_VERIFICATION_FAILED]: { httpStatus: 500, message: 'Payment verification failed' },
  [ErrorCode.REFUND_PROCESSING_FAILED]: { httpStatus: 500, message: 'Refund processing failed' },

  [ErrorCode.DATABASE_CONNECTION_ERROR]: { httpStatus: 503, message: 'Database connection error' },
  [ErrorCode.REQUEST_TIMEOUT]: { httpStatus: 408, message: 'Request timeout' },
  [ErrorCode.INTERNAL_ERROR]: { httpStatus: 500, message: 'Internal server error' },
  [ErrorCode.UNKNOWN_ERROR]: { httpStatus: 500, message: 'Unknown error' }
};

export function resolveErrorCode(code: string | undefined, fallbackMessage: string, statusCode: number): { code: string; message: string; status: number } {
  if (!code) return { code: ErrorCode.UNKNOWN_ERROR, message: fallbackMessage, status: statusCode };
  const mapped = ERROR_CODE_MAP[code as ErrorCode];
  if (!mapped) return { code, message: fallbackMessage, status: statusCode };
  return { code, message: mapped.message, status: mapped.httpStatus };
}
