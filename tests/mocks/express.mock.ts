import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../src/middleware/auth.middleware';

export const createMockRequest = (body: any = {}, params: any = {}, query: any = {}, user?: any): Partial<AuthenticatedRequest> => ({
  body,
  params,
  query,
  user,
  headers: {},
  cookies: {},
  ip: '127.0.0.1',
  method: 'GET',
  url: '/test',
  path: '/test',  get: jest.fn((headerName: string) => {
    if (headerName === 'set-cookie') {
      return ['mock-cookie=value'];
    }
    const headers: Record<string, string> = {
      'user-agent': 'Jest Test Agent',
      'content-type': 'application/json',
      'authorization': 'Bearer test-token'
    };
    return headers[headerName.toLowerCase()];
  }) as any
});

export const createMockResponse = (): Partial<Response> => {
  const res: Partial<Response> = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
  };
  return res;
};

export const createMockNext = () => jest.fn();

// Mock user para tests
export const mockUser = {
  id: 1,
  email: 'test@example.com',
  first_name: 'Test',
  last_name: 'User',
  is_admin: false,
  created_at: new Date(),
  updated_at: new Date(),
};

export const mockAdminUser = {
  ...mockUser,
  id: 2,
  email: 'admin@example.com',
  is_admin: true,
};

// Export aliases for backward compatibility
export const mockRequest = createMockRequest;
export const mockResponse = createMockResponse;
export const mockAuthenticatedRequest = (body: any = {}, params: any = {}, query: any = {}, user: any = mockUser) => 
  createMockRequest(body, params, query, user);

export const testUser = mockUser;
export const testUserData = {
  email: 'test@example.com',
  password: 'password123',
  first_name: 'Test',
  last_name: 'User',
};
