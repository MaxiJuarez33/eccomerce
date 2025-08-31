import { authenticate } from '../../src/middleware/auth.middleware';
import { createMockRequest, createMockResponse, createMockNext } from '../mocks/express.mock';
import { mockJWT, resetExternalMocks } from '../mocks/external.mock';

// Mock del pool de base de datos
const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    connect: jest.fn().mockResolvedValue(mockClient),
    query: jest.fn(),
  },
}));

describe('Auth Middleware', () => {
  let mockReq: any;
  let mockRes: any;
  let mockNext: any;

  beforeEach(() => {
    resetExternalMocks();
    mockReq = createMockRequest();
    mockRes = createMockResponse();
    mockNext = createMockNext();
    
    // Reset database mock
    mockClient.query.mockReset();
  });

  describe('authenticate middleware', () => {
    it('should authenticate user with valid token', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        is_admin: false,
      };      mockReq.headers.authorization = 'Bearer valid-token';
      mockJWT.verify.mockReturnValue({ userId: '1', id: '1', email: 'test@example.com' });
      mockClient.query.mockResolvedValueOnce({ rows: [mockUser] });

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockJWT.verify).toHaveBeenCalledWith('valid-token', process.env.JWT_SECRET);
      expect(mockClient.query).toHaveBeenCalledWith(
        'SELECT id, email, first_name, last_name, is_admin, created_at, updated_at FROM users WHERE id = $1',
        [1]
      );
      expect(mockReq.user).toEqual(mockUser);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should reject request without authorization header', async () => {
      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Access token is required',
          error: 'AUTH_REQUIRED',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request with malformed authorization header', async () => {
      mockReq.headers.authorization = 'InvalidFormat';

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Invalid token format',
          error: 'INVALID_TOKEN_FORMAT',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request with invalid token', async () => {
      mockReq.headers.authorization = 'Bearer invalid-token';
      mockJWT.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Invalid or expired token',
          error: 'INVALID_TOKEN',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request for non-existent user', async () => {
      mockReq.headers.authorization = 'Bearer valid-token';
      mockJWT.verify.mockReturnValue({ userId: '999', id: '999', email: 'test@example.com' });
      mockClient.query.mockResolvedValueOnce({ rows: [] });

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'User not found',
          error: 'USER_NOT_FOUND',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle database errors', async () => {
      mockReq.headers.authorization = 'Bearer valid-token';
      mockJWT.verify.mockReturnValue({ userId: '1', id: '1', email: 'test@example.com' });
      mockClient.query.mockRejectedValueOnce(new Error('Database error'));

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Authentication error',
          error: 'AUTH_ERROR',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle expired JWT tokens', async () => {
      mockReq.headers.authorization = 'Bearer expired-token';
      mockJWT.verify.mockImplementation(() => {
        const error = new Error('jwt expired');
        error.name = 'TokenExpiredError';
        throw error;
      });

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Token has expired',
          error: 'TOKEN_EXPIRED',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle malformed JWT tokens', async () => {
      mockReq.headers.authorization = 'Bearer malformed-token';
      mockJWT.verify.mockImplementation(() => {
        const error = new Error('jwt malformed');
        error.name = 'JsonWebTokenError';
        throw error;
      });

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Invalid token format',
          error: 'MALFORMED_TOKEN',
        })
      );
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});
