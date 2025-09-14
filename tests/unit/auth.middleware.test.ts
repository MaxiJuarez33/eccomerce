import { authenticate } from '../../src/middleware/auth.middleware';
import { createMockRequest, createMockResponse, createMockNext } from '../mocks/express.mock';
import { mockJWT, resetExternalMocks } from '../mocks/external.mock';
import { supabase } from '../../src/config/supabase';
import { ErrorCode } from '../../src/types/error-codes';

jest.mock('../../src/config/supabase');
const mockedSupabase = supabase as any;

describe('Auth Middleware', () => {
  let mockReq: any;
  let mockRes: any;
  let mockNext: any;

  beforeEach(() => {
    resetExternalMocks();
    mockReq = createMockRequest();
    mockRes = createMockResponse();
    mockNext = createMockNext();
    
    // Reset Supabase mock chain
    mockedSupabase.from = jest.fn();
  });

  describe('authenticate middleware', () => {
    it('should authenticate user with valid token', async () => {
      const mockUser = { id: 1, email: 'test@example.com', is_admin: false };
      mockReq.headers.authorization = 'Bearer valid-token';
  mockJWT.verify.mockReturnValue({ id: '1', userId: '1', email: 'test@example.com' });
      mockedSupabase.from.mockReturnValue({
        select: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: mockUser, error: null })
          })
        })
      });

      await authenticate(mockReq, mockRes, mockNext);

      expect(mockJWT.verify).toHaveBeenCalledWith('valid-token', process.env.JWT_SECRET);
      expect(mockReq.user).toEqual({ id: 1, email: 'test@example.com', isAdmin: false });
      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should reject request without authorization header', async () => {
      await authenticate(mockReq, mockRes, mockNext);
      // Middleware now calls next(error); response handled globally
      expect(mockNext).toHaveBeenCalled();
      const err = mockNext.mock.calls[0][0];
      expect(err.code).toBe(ErrorCode.TOKEN_MISSING);
    });

    it('should reject request with malformed authorization header', async () => {
      mockReq.headers.authorization = 'InvalidFormat';
      await authenticate(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
      const err = mockNext.mock.calls[0][0];
      expect(err.code).toBe(ErrorCode.TOKEN_MISSING); // extractTokenFromHeader yields null
    });

    it('should reject request with invalid token', async () => {
      mockReq.headers.authorization = 'Bearer invalid-token';
      mockJWT.verify.mockImplementation(() => { throw new Error('bad'); });
      await authenticate(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
      const err = mockNext.mock.calls[0][0];
      expect(err).toBeInstanceOf(Error);
    });

    it('should reject request for non-existent user', async () => {
      mockReq.headers.authorization = 'Bearer valid-token';
  mockJWT.verify.mockReturnValue({ id: '999', userId: '999', email: 'ghost@example.com' });
      mockedSupabase.from.mockReturnValue({
        select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null, error: { code: 'PGRST116' } }) }) })
      });
      await authenticate(mockReq, mockRes, mockNext);
      const err = mockNext.mock.calls[0][0];
      expect(err.code).toBe(ErrorCode.USER_NOT_FOUND);
    });

    it('should handle database errors', async () => {
      mockReq.headers.authorization = 'Bearer valid-token';
  mockJWT.verify.mockReturnValue({ id: '1', userId: '1', email: 'test@example.com' });
      mockedSupabase.from.mockReturnValue({
        select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null, error: { message: 'db fail' } }) }) })
      });
      await authenticate(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should propagate expired JWT tokens error', async () => {
      mockReq.headers.authorization = 'Bearer expired-token';
      mockJWT.verify.mockImplementation(() => { const e:any = new Error('jwt expired'); e.name='TokenExpiredError'; throw e; });
      await authenticate(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should propagate malformed JWT tokens error', async () => {
      mockReq.headers.authorization = 'Bearer malformed-token';
      mockJWT.verify.mockImplementation(() => { const e:any = new Error('jwt malformed'); e.name='JsonWebTokenError'; throw e; });
      await authenticate(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });
  });
});
