import { Request, Response, NextFunction } from 'express';
import { ErrorCode, resolveErrorCode } from '../types/error-codes';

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
  res: Response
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
    code = ErrorCode.VALIDATION_ERROR;
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Authentication failed: Invalid or malformed token';
    code = ErrorCode.AUTH_INVALID_TOKEN;
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication failed: Token has expired';
    code = ErrorCode.AUTH_TOKEN_EXPIRED;
  } else if (error.name === 'SyntaxError' && error.message.includes('JSON')) {
    statusCode = 400;
    message = 'Invalid JSON format in request body';
    code = ErrorCode.INVALID_JSON;
  } else if (error.code === '23505') { // PostgreSQL unique violation
    statusCode = 409;
    message = 'Resource already exists: This record violates a unique constraint';
    code = ErrorCode.DUPLICATE_RESOURCE;
    // Extract field name from PostgreSQL error detail if available
    if ((error as any).detail) {
      details = { constraint: (error as any).detail };
    }
  } else if (error.code === '23503') { // PostgreSQL foreign key violation
    statusCode = 400;
    message = 'Invalid reference: Referenced resource does not exist';
  code = ErrorCode.INVALID_REFERENCE;
    if ((error as any).detail) {
      details = { constraint: (error as any).detail };
    }
  } else if (error.code === '23502') { // PostgreSQL not null violation
    statusCode = 400;
    message = 'Missing required field: A required database field is null';
  code = ErrorCode.MISSING_REQUIRED_FIELD;
    if ((error as any).column) {
      details = { field: (error as any).column };
    }
  } else if (error.message && error.message.includes('constructor')) {
    // Handle class-transformer/class-validator errors
    statusCode = 400;
    message = 'Invalid request format: Unable to process the provided data structure';
  code = ErrorCode.INVALID_REQUEST_FORMAT;
  } else if (error.message && error.message.includes('ECONNREFUSED')) {
    statusCode = 503;
    message = 'Service unavailable: Unable to connect to database';
  code = ErrorCode.DATABASE_CONNECTION_ERROR;
  } else if (error.message && error.message.includes('timeout')) {
    statusCode = 408;
    message = 'Request timeout: Operation took too long to complete';
  code = ErrorCode.REQUEST_TIMEOUT;
  }
  // Don't send stack trace in production
  const isDevelopment = process.env.NODE_ENV === 'development';

  const resolved = resolveErrorCode(code, message, statusCode);
  const errorResponse: any = {
    success: false,
    error: {
      message: resolved.message,
      code: resolved.code,
      statusCode: resolved.status,
      timestamp: new Date().toISOString(),
      ...(details && { details }),
      ...(isDevelopment && {
        stack: error.stack,
        originalError: error.name
      })
    }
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
export type AsyncRouteHandler = (req: Request, res: Response, next: NextFunction) => any | Promise<any>;
export const asyncHandler = (fn: AsyncRouteHandler) => (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = fn(req, res, next);
    if (result && typeof (result as Promise<any>).then === 'function') {
      (result as Promise<any>).catch(next);
    }
  } catch (err) {
    next(err as any);
  }
};

// Common error factory functions
export const createError = {
  badRequest: (message: string = 'Bad request', code: ErrorCode = ErrorCode.BAD_REQUEST, details?: any) =>
    new CustomError(message, 400, code, details),
  unauthorized: (message: string = 'Authentication required', code: ErrorCode = ErrorCode.AUTH_REQUIRED, details?: any) =>
    new CustomError(message, 401, code, details),
  forbidden: (message: string = 'Access denied', code: ErrorCode = ErrorCode.FORBIDDEN, details?: any) =>
    new CustomError(message, 403, code, details),
  notFound: (message: string = 'Resource not found', code: ErrorCode = ErrorCode.NOT_FOUND, details?: any) =>
    new CustomError(message, 404, code, details),
  conflict: (message: string = 'Resource conflict', code: ErrorCode = ErrorCode.DUPLICATE_RESOURCE, details?: any) =>
    new CustomError(message, 409, code, details),
  internal: (message: string = 'Internal server error', code: ErrorCode = ErrorCode.INTERNAL_ERROR, details?: any) =>
    new CustomError(message, 500, code, details),
  missingFields: (fields: string[], entity?: string) => {
    const message = entity ? `Missing required fields for ${entity}: ${fields.join(', ')}` : `Missing required fields: ${fields.join(', ')}`;
    return new CustomError(message, 400, ErrorCode.MISSING_REQUIRED_FIELDS, { missingFields: fields, entity });
  },
  invalidFields: (fields: { field: string; reason: string }[], entity?: string) => {
    const message = entity ? `Invalid field values for ${entity}` : 'Invalid field values provided';
    return new CustomError(message, 400, ErrorCode.INVALID_FIELD_VALUES, { invalidFields: fields, entity });
  },
  duplicateResource: (field: string, value: any, entity?: string) => {
    const message = entity ? `${entity} with ${field} '${value}' already exists` : `Resource with ${field} '${value}' already exists`;
    return new CustomError(message, 409, ErrorCode.DUPLICATE_RESOURCE, { field, value, entity });
  },
  invalidCredentials: (details?: any) => new CustomError('Invalid email or password', 401, ErrorCode.AUTH_INVALID_CREDENTIALS, details),
  tokenExpired: (details?: any) => new CustomError('Authentication token has expired', 401, ErrorCode.AUTH_TOKEN_EXPIRED, details),
  insufficientPermissions: (action?: string, resource?: string) => {
    const message = action && resource ? `Insufficient permissions to ${action} ${resource}` : 'Insufficient permissions to perform this action';
    return new CustomError(message, 403, ErrorCode.INSUFFICIENT_PERMISSIONS, { action, resource });
  }
};

// No default export to avoid namespace-style pattern; use named exports instead.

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