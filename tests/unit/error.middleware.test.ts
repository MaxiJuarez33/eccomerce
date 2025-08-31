import { Request, Response, NextFunction } from 'express';
import { 
  errorHandler, 
  asyncHandler, 
  CustomError, 
  createError,
  sendErrorResponse,
  sendSuccessResponse 
} from '../../src/middleware/error.middleware';
import { mockRequest, mockResponse } from '../mocks/express.mock';
import '../jest.setup';

describe('Error Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('CustomError', () => {
    it('should create custom error with default values', () => {
      const error = new CustomError('Test error');

      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBeUndefined();
      expect(error.details).toBeUndefined();
    });

    it('should create custom error with all properties', () => {
      const details = { field: 'email' };
      const error = new CustomError('Test error', 400, 'TEST_ERROR', details, false);

      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(false);
      expect(error.code).toBe('TEST_ERROR');
      expect(error.details).toEqual(details);
    });
  });

  describe('createError factory functions', () => {
    it('should create bad request error', () => {
      const error = createError.badRequest('Invalid data', 'INVALID_DATA');

      expect(error.message).toBe('Invalid data');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('INVALID_DATA');
    });

    it('should create unauthorized error', () => {
      const error = createError.unauthorized();

      expect(error.message).toBe('Authentication required');
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('UNAUTHORIZED');
    });

    it('should create forbidden error', () => {
      const error = createError.forbidden('Access denied');

      expect(error.message).toBe('Access denied');
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('FORBIDDEN');
    });

    it('should create not found error', () => {
      const error = createError.notFound('User not found');

      expect(error.message).toBe('User not found');
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe('NOT_FOUND');
    });

    it('should create conflict error', () => {
      const error = createError.conflict('Resource exists');

      expect(error.message).toBe('Resource exists');
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe('CONFLICT');
    });

    it('should create internal error', () => {
      const error = createError.internal('Server error');

      expect(error.message).toBe('Server error');
      expect(error.statusCode).toBe(500);
      expect(error.code).toBe('INTERNAL_ERROR');
    });

    it('should create missing fields error', () => {
      const error = createError.missingFields(['email', 'password'], 'User');

      expect(error.message).toBe('Missing required fields for User: email, password');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('MISSING_REQUIRED_FIELDS');
      expect(error.details).toEqual({
        missingFields: ['email', 'password'],
        entity: 'User'
      });
    });

    it('should create invalid fields error', () => {
      const fields = [
        { field: 'email', reason: 'Invalid format' },
        { field: 'age', reason: 'Must be positive' }
      ];
      const error = createError.invalidFields(fields, 'User');

      expect(error.message).toBe('Invalid field values for User');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('INVALID_FIELD_VALUES');
      expect(error.details).toEqual({
        invalidFields: fields,
        entity: 'User'
      });
    });

    it('should create duplicate resource error', () => {
      const error = createError.duplicateResource('email', 'test@example.com', 'User');

      expect(error.message).toBe("User with email 'test@example.com' already exists");
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe('DUPLICATE_RESOURCE');
      expect(error.details).toEqual({
        field: 'email',
        value: 'test@example.com',
        entity: 'User'
      });
    });

    it('should create invalid credentials error', () => {
      const error = createError.invalidCredentials();

      expect(error.message).toBe('Invalid email or password');
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('INVALID_CREDENTIALS');
    });

    it('should create token expired error', () => {
      const error = createError.tokenExpired();

      expect(error.message).toBe('Authentication token has expired');
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('TOKEN_EXPIRED');
    });

    it('should create insufficient permissions error', () => {
      const error = createError.insufficientPermissions('delete', 'user');

      expect(error.message).toBe('Insufficient permissions to delete user');
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('INSUFFICIENT_PERMISSIONS');
      expect(error.details).toEqual({
        action: 'delete',
        resource: 'user'
      });
    });
  });

  describe('errorHandler', () => {
    beforeEach(() => {
      // Set development environment for testing
      process.env.NODE_ENV = 'development';
    });

    it('should handle custom error', () => {
      const error = new CustomError('Test error', 400, 'TEST_ERROR', { field: 'test' });

      errorHandler(error, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Test error',
          code: 'TEST_ERROR',
          statusCode: 400,
          timestamp: expect.any(String),
          details: { field: 'test' },
          stack: expect.any(String),
          originalError: 'CustomError',
          request: {
            method: req.method,
            url: req.url,
            userAgent: req.get?.('User-Agent')
          }
        }
      });
    });

    it('should handle ValidationError', () => {
      const error = new Error('Validation failed');
      error.name = 'ValidationError';

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Validation error: Please check the provided data',
            code: 'VALIDATION_ERROR',
            statusCode: 400
          })
        })
      );
    });

    it('should handle JsonWebTokenError', () => {
      const error = new Error('Invalid token');
      error.name = 'JsonWebTokenError';

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Authentication failed: Invalid or malformed token',
            code: 'INVALID_TOKEN',
            statusCode: 401
          })
        })
      );
    });

    it('should handle TokenExpiredError', () => {
      const error = new Error('Token expired');
      error.name = 'TokenExpiredError';

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Authentication failed: Token has expired',
            code: 'TOKEN_EXPIRED',
            statusCode: 401
          })
        })
      );
    });

    it('should handle JSON SyntaxError', () => {
      const error = new Error('Unexpected token in JSON');
      error.name = 'SyntaxError';

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Invalid JSON format in request body',
            code: 'INVALID_JSON',
            statusCode: 400
          })
        })
      );
    });

    it('should handle PostgreSQL unique violation (23505)', () => {
      const error = new Error('Unique violation') as any;
      error.code = '23505';
      error.detail = 'Key (email)=(test@example.com) already exists.';

      errorHandler(error, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Resource already exists: This record violates a unique constraint',
            code: 'DUPLICATE_RESOURCE',
            statusCode: 409,
            details: { constraint: 'Key (email)=(test@example.com) already exists.' }
          })
        })
      );
    });

    it('should handle PostgreSQL foreign key violation (23503)', () => {
      const error = new Error('Foreign key violation') as any;
      error.code = '23503';
      error.detail = 'Key (user_id)=(123) is not present in table "users".';

      errorHandler(error, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Invalid reference: Referenced resource does not exist',
            code: 'INVALID_REFERENCE',
            statusCode: 400,
            details: { constraint: 'Key (user_id)=(123) is not present in table "users".' }
          })
        })
      );
    });

    it('should handle PostgreSQL not null violation (23502)', () => {
      const error = new Error('Not null violation') as any;
      error.code = '23502';
      error.column = 'email';

      errorHandler(error, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Missing required field: A required database field is null',
            code: 'MISSING_REQUIRED_FIELD',
            statusCode: 400,
            details: { field: 'email' }
          })
        })
      );
    });

    it('should handle connection errors', () => {
      const error = new Error('ECONNREFUSED: Connection refused');

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Service unavailable: Unable to connect to database',
            code: 'DATABASE_CONNECTION_ERROR',
            statusCode: 503
          })
        })
      );
    });

    it('should handle timeout errors', () => {
      const error = new Error('Request timeout exceeded');

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(408);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Request timeout: Operation took too long to complete',
            code: 'REQUEST_TIMEOUT',
            statusCode: 408
          })
        })
      );
    });

    it('should not include stack trace in production', () => {
      process.env.NODE_ENV = 'production';
      const error = new CustomError('Test error', 400);

      errorHandler(error, req as Request, res as Response, next);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Test error',
          code: 'UNKNOWN_ERROR',
          statusCode: 400,
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle unknown errors with default values', () => {
      const error = new Error('Unknown error');

      errorHandler(error as any, req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: 'Unknown error',
            code: 'UNKNOWN_ERROR',
            statusCode: 500
          })
        })
      );
    });
  });

  describe('asyncHandler', () => {
    it('should handle successful async function', async () => {
      const asyncFn = jest.fn().mockResolvedValue('success');
      const wrappedFn = asyncHandler(asyncFn);

      await wrappedFn(req as Request, res as Response, next);

      expect(asyncFn).toHaveBeenCalledWith(req, res, next);
      expect(next).not.toHaveBeenCalled();
    });

    it('should catch and pass error to next', async () => {
      const error = new Error('Async error');
      const asyncFn = jest.fn().mockRejectedValue(error);
      const wrappedFn = asyncHandler(asyncFn);

      await wrappedFn(req as Request, res as Response, next);

      expect(asyncFn).toHaveBeenCalledWith(req, res, next);
      expect(next).toHaveBeenCalledWith(error);
    });

    it('should handle synchronous errors', async () => {
      const error = new Error('Sync error');
      const asyncFn = jest.fn().mockImplementation(() => {
        throw error;
      });
      const wrappedFn = asyncHandler(asyncFn);

      await wrappedFn(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe('sendErrorResponse', () => {
    it('should send error response with all parameters', () => {
      const details = { field: 'email' };

      sendErrorResponse(res as Response, 400, 'Bad request', 'BAD_REQUEST', details);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Bad request',
          code: 'BAD_REQUEST',
          statusCode: 400,
          timestamp: expect.any(String),
          details
        }
      });
    });

    it('should send error response with default code', () => {
      sendErrorResponse(res as Response, 500, 'Internal error');

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Internal error',
          code: 'UNKNOWN_ERROR',
          statusCode: 500,
          timestamp: expect.any(String)
        }
      });
    });
  });

  describe('sendSuccessResponse', () => {
    it('should send success response with data and message', () => {
      const data = { id: 1, name: 'Test' };

      sendSuccessResponse(res as Response, data, 'Success message', 201);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Success message',
        data,
        timestamp: expect.any(String)
      });
    });

    it('should send success response with default status code', () => {
      const data = { id: 1 };

      sendSuccessResponse(res as Response, data);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data,
        timestamp: expect.any(String)
      });
    });

    it('should send success response without data', () => {
      sendSuccessResponse(res as Response, undefined, 'Operation completed');

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Operation completed',
        timestamp: expect.any(String)
      });
    });

    it('should handle falsy data values', () => {
      sendSuccessResponse(res as Response, 0);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: 0,
        timestamp: expect.any(String)
      });
    });
  });
});
