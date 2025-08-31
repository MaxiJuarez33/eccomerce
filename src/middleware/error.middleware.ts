import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  code?: string;
  details?: any;
}

// Custom error class
export class CustomError extends Error implements AppError {
  statusCode: number;
  isOperational: boolean;
  code?: string;
  details?: any;

  constructor(
    message: string,
    statusCode: number = 500,
    code?: string,
    details?: any,
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;
    this.details = details;

    // Capture stack trace (excluding constructor call)
    Error.captureStackTrace(this, this.constructor);
  }
}

// Error handler middleware
export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let { statusCode = 500, message, code, details } = error;

  // Log error details (you might want to use a proper logger in production)
  console.error('Error occurred:', {
    message: error.message,
    statusCode,
    code,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });  // Handle specific types of errors
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error: Please check the provided data';
    code = 'VALIDATION_ERROR';
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Authentication failed: Invalid or malformed token';
    code = 'INVALID_TOKEN';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication failed: Token has expired';
    code = 'TOKEN_EXPIRED';
  } else if (error.name === 'SyntaxError' && error.message.includes('JSON')) {
    statusCode = 400;
    message = 'Invalid JSON format in request body';
    code = 'INVALID_JSON';  } else if (error.code === '23505') { // PostgreSQL unique violation
    statusCode = 409;
    message = 'Resource already exists: This record violates a unique constraint';
    code = 'DUPLICATE_RESOURCE';
    // Extract field name from PostgreSQL error detail if available
    if ((error as any).detail) {
      details = { constraint: (error as any).detail };
    }
  } else if (error.code === '23503') { // PostgreSQL foreign key violation
    statusCode = 400;
    message = 'Invalid reference: Referenced resource does not exist';
    code = 'INVALID_REFERENCE';
    if ((error as any).detail) {
      details = { constraint: (error as any).detail };
    }
  } else if (error.code === '23502') { // PostgreSQL not null violation
    statusCode = 400;
    message = 'Missing required field: A required database field is null';
    code = 'MISSING_REQUIRED_FIELD';
    if ((error as any).column) {
      details = { field: (error as any).column };
    }
  } else if (error.message && error.message.includes('constructor')) {
    // Handle class-transformer/class-validator errors
    statusCode = 400;
    message = 'Invalid request format: Unable to process the provided data structure';
    code = 'INVALID_REQUEST_FORMAT';
  } else if (error.message && error.message.includes('ECONNREFUSED')) {
    statusCode = 503;
    message = 'Service unavailable: Unable to connect to database';
    code = 'DATABASE_CONNECTION_ERROR';
  } else if (error.message && error.message.includes('timeout')) {
    statusCode = 408;
    message = 'Request timeout: Operation took too long to complete';
    code = 'REQUEST_TIMEOUT';
  }
  // Don't send stack trace in production
  const isDevelopment = process.env.NODE_ENV === 'development';

  const errorResponse: any = {
    success: false,
    error: {
      message,
      code: code || 'UNKNOWN_ERROR',
      statusCode,
      timestamp: new Date().toISOString(),
      ...(details && { details }),
      ...(isDevelopment && { 
        stack: error.stack,
        originalError: error.name
      }),
    },
  };

  // Add request info in development
  if (isDevelopment) {
    errorResponse.error.request = {
      method: req.method,
      url: req.url,
      userAgent: req.get('User-Agent'),
    };
  }

  res.status(statusCode).json(errorResponse);
};

// Async error wrapper for route handlers
export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Common error factory functions
export const createError = {
  badRequest: (message: string = 'Bad request', code?: string, details?: any) =>
    new CustomError(message, 400, code || 'BAD_REQUEST', details),
  
  unauthorized: (message: string = 'Authentication required', code?: string, details?: any) =>
    new CustomError(message, 401, code || 'UNAUTHORIZED', details),
  
  forbidden: (message: string = 'Access denied', code?: string, details?: any) =>
    new CustomError(message, 403, code || 'FORBIDDEN', details),
  
  notFound: (message: string = 'Resource not found', code?: string, details?: any) =>
    new CustomError(message, 404, code || 'NOT_FOUND', details),
  
  conflict: (message: string = 'Resource conflict', code?: string, details?: any) =>
    new CustomError(message, 409, code || 'CONFLICT', details),
  
  internal: (message: string = 'Internal server error', code?: string, details?: any) =>
    new CustomError(message, 500, code || 'INTERNAL_ERROR', details),

  // Nuevas funciones específicas para casos comunes
  missingFields: (fields: string[], entity?: string) => {
    const message = entity 
      ? `Missing required fields for ${entity}: ${fields.join(', ')}`
      : `Missing required fields: ${fields.join(', ')}`;
    return new CustomError(message, 400, 'MISSING_REQUIRED_FIELDS', { missingFields: fields, entity });
  },

  invalidFields: (fields: { field: string; reason: string }[], entity?: string) => {
    const message = entity
      ? `Invalid field values for ${entity}`
      : 'Invalid field values provided';
    return new CustomError(message, 400, 'INVALID_FIELD_VALUES', { invalidFields: fields, entity });
  },

  duplicateResource: (field: string, value: any, entity?: string) => {
    const message = entity
      ? `${entity} with ${field} '${value}' already exists`
      : `Resource with ${field} '${value}' already exists`;
    return new CustomError(message, 409, 'DUPLICATE_RESOURCE', { field, value, entity });
  },

  invalidCredentials: (details?: any) =>
    new CustomError('Invalid email or password', 401, 'INVALID_CREDENTIALS', details),

  tokenExpired: (details?: any) =>
    new CustomError('Authentication token has expired', 401, 'TOKEN_EXPIRED', details),

  insufficientPermissions: (action?: string, resource?: string) => {
    const message = action && resource 
      ? `Insufficient permissions to ${action} ${resource}`
      : 'Insufficient permissions to perform this action';
    return new CustomError(message, 403, 'INSUFFICIENT_PERMISSIONS', { action, resource });
  }
};

export default {
  errorHandler,
  asyncHandler,
  CustomError,
  createError,
};

// Helper function to send consistent error responses from controllers
export const sendErrorResponse = (
  res: Response, 
  statusCode: number, 
  message: string, 
  code?: string, 
  details?: any
) => {
  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code: code || 'UNKNOWN_ERROR',
      statusCode,
      timestamp: new Date().toISOString(),
      ...(details && { details })
    }
  });
};

// Helper function to send consistent success responses
export const sendSuccessResponse = (
  res: Response,
  data?: any,
  message?: string,
  statusCode: number = 200
) => {
  res.status(statusCode).json({
    success: true,
    ...(message && { message }),
    ...(data !== undefined && { data }),
    timestamp: new Date().toISOString()
  });
};