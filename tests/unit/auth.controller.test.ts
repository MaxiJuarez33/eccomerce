import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { register, login, getProfile, updateProfile } from '../../src/controllers/auth-supabase.controller';
import { supabase } from '../../src/config/supabase';
import { AuthenticatedRequest } from '../../src/middleware/auth.middleware';
import { mockRequest, mockResponse, mockAuthenticatedRequest, testUser, testUserData } from '../mocks/express.mock';
import '../jest.setup';

// Mock dependencies
jest.mock('../../src/config/supabase');
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');

const mockedSupabase = supabase as jest.Mocked<typeof supabase>;
const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;
const mockedJwt = jwt as jest.Mocked<typeof jwt>;

describe('Auth Controller', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let authReq: Partial<AuthenticatedRequest>;

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    authReq = mockAuthenticatedRequest();
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerData = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
      password: 'password123'
    };

    beforeEach(() => {
      req.body = registerData;
    });

    it('should register a new user successfully', async () => {
      // Mock user doesn't exist check
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' } // No rows found
            })
          })
        })
      } as any);

      // Mock password hashing
      mockedBcrypt.hash.mockResolvedValue('hashedPassword123' as never);

      // Mock user creation
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any).mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { ...testUser, id: '123' },
              error: null
            })
          })
        })
      } as any);

      // Mock JWT generation
      mockedJwt.sign.mockReturnValue('jwt-token' as never);

      await register(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'User registered successfully',
        data: {
          user: expect.objectContaining({
            id: '123',
            email: registerData.email,
            first_name: registerData.first_name,
            last_name: registerData.last_name
          }),
          token: 'jwt-token'
        }
      });
    });

    it('should return error if email already exists', async () => {
      // Mock user already exists
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testUser,
              error: null
            })
          })
        })
      } as any);

      await register(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Email already registered',
          code: 'EMAIL_EXISTS'
        }
      });
    });

    it('should handle database error during user check', async () => {
      // Mock database error
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'DATABASE_ERROR', message: 'Connection failed' }
            })
          })
        })
      } as any);

      await register(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Internal server error',
          code: 'SERVER_ERROR'
        }
      });
    });

    it('should handle error during user creation', async () => {
      // Mock user doesn't exist
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      // Mock password hashing
      mockedBcrypt.hash.mockResolvedValue('hashedPassword123' as never);

      // Mock user creation error
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any).mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Insert failed' }
            })
          })
        })
      } as any);

      await register(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Internal server error',
          code: 'SERVER_ERROR'
        }
      });
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'john@example.com',
      password: 'password123'
    };

    beforeEach(() => {
      req.body = loginData;
    });

    it('should login user successfully', async () => {
      // Mock user found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { ...testUser, password_hash: 'hashedPassword' },
              error: null
            })
          })
        })
      } as any);

      // Mock password verification
      mockedBcrypt.compare.mockResolvedValue(true as never);

      // Mock JWT generation
      mockedJwt.sign.mockReturnValue('jwt-token' as never);

      await login(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Login successful',
        data: {
          user: expect.objectContaining({
            id: testUser.id,
            email: testUser.email,
            first_name: testUser.first_name,
            last_name: testUser.last_name
          }),
          token: 'jwt-token'
        }
      });
    });

    it('should return error if user not found', async () => {
      // Mock user not found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await login(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Invalid credentials',
          code: 'INVALID_CREDENTIALS'
        }
      });
    });

    it('should return error if password is invalid', async () => {
      // Mock user found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { ...testUser, password_hash: 'hashedPassword' },
              error: null
            })
          })
        })
      } as any);

      // Mock password verification failure
      mockedBcrypt.compare.mockResolvedValue(false as never);

      await login(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Invalid credentials',
          code: 'INVALID_CREDENTIALS'
        }
      });
    });

    it('should handle database error', async () => {
      // Mock database error
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockRejectedValue(new Error('Database connection failed'))
          })
        })
      } as any);

      await login(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Internal server error',
          code: 'SERVER_ERROR'
        }
      });
    });
  });

  describe('getProfile', () => {
    it('should get user profile successfully', async () => {
      // Mock user found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testUserData,
              error: null
            })
          })
        })
      } as any);

      await getProfile(authReq as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: testUserData
      });
    });

    it('should throw error if user not authenticated', async () => {
      authReq.user = undefined;

      await expect(getProfile(authReq as AuthenticatedRequest, res as Response))
        .rejects.toThrow('User not authenticated');
    });

    it('should throw error if user not found', async () => {
      // Mock user not found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(getProfile(authReq as AuthenticatedRequest, res as Response))
        .rejects.toThrow('User not found');
    });
  });

  describe('updateProfile', () => {
    const updateData = {
      first_name: 'Jane',
      last_name: 'Smith',
      phone: '+1234567890'
    };

    beforeEach(() => {
      req.body = updateData;
    });

    it('should update user profile successfully', async () => {
      const updatedUser = { ...testUserData, ...updateData };

      // Mock successful update
      mockedSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: updatedUser,
                error: null
              })
            })
          })
        })
      } as any);

      await updateProfile({...authReq, body: updateData} as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Profile updated successfully',
        data: updatedUser
      });
    });

    it('should throw error if user not authenticated', async () => {
      const unauthReq = { ...authReq, user: undefined } as AuthenticatedRequest;

      await expect(updateProfile(unauthReq, res as Response))
        .rejects.toThrow('User not authenticated');
    });

    it('should return error if no data provided', async () => {
      const emptyReq = { ...authReq, body: {} } as AuthenticatedRequest;

      await updateProfile(emptyReq, res as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'No data provided for update',
          code: 'NO_UPDATE_DATA'
        }
      });
    });

    it('should handle update error', async () => {
      // Mock update error
      mockedSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { message: 'Update failed' }
              })
            })
          })
        })
      } as any);

      await expect(updateProfile({...authReq, body: updateData} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Failed to update profile');
    });

    it('should update only provided fields', async () => {
      const partialUpdate = { first_name: 'Jane' };
      const updatedUser = { ...testUserData, first_name: 'Jane' };

      mockedSupabase.from.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: updatedUser,
                error: null
              })
            })
          })
        })
      } as any);

      await updateProfile({...authReq, body: partialUpdate} as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Profile updated successfully',
        data: updatedUser
      });
    });
  });
});
