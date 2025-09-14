import { Request, Response, NextFunction } from "express";

import { verifyToken, extractTokenFromHeader, supabase } from "../config";
import { CacheService, CACHE_TIMES } from "../services";

import { createError } from "."; // from barrel index in middleware
import { ErrorCode } from '../types/error-codes';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    isAdmin: boolean;
  };
}

// Middleware to authenticate JWT token
export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
  throw createError.unauthorized("Access token required", ErrorCode.TOKEN_MISSING);
    }

    const decoded = verifyToken(token);

    const cacheKey = CacheService.generateKey('user_auth', decoded.id);
    const cached = CacheService.get<{ id: number; email: string; is_admin: boolean }>(cacheKey);

    if (cached) {
      req.user = { id: cached.id, email: cached.email, isAdmin: cached.is_admin };
      return next();
    }

    // 🔥 VALIDACIÓN CRÍTICA: Verificar que el usuario aún existe (cache miss)
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, is_admin')
      .eq('id', decoded.id)
      .single();

    if (error || !user) {
  throw createError.unauthorized("User account no longer exists", ErrorCode.USER_NOT_FOUND);
    }

    // Cachear brevemente (3 minutos o menor TTL específico para USER_DATA)
    CacheService.set(cacheKey, user, CACHE_TIMES.USER_DATA);

    req.user = { id: user.id, email: user.email, isAdmin: user.is_admin };
    
    next();
  } catch (error) {
    next(error);
  }
};

// Middleware to check if user is admin
export const requireAdmin = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    return next(
      createError.unauthorized("Authentication required", ErrorCode.AUTH_REQUIRED)
    );
  }
  if (!req.user.isAdmin) {
    return next(
      createError.forbidden("Admin access required", ErrorCode.ADMIN_REQUIRED)
    );
  }

  next();
};

// Optional authentication - doesn't throw error if no token provided
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (token) {
      const decoded = verifyToken(token);
      const cacheKey = CacheService.generateKey('user_auth', decoded.id);
      const cached = CacheService.get<{ id: number; email: string; is_admin: boolean }>(cacheKey);
      if (cached) {
        req.user = { id: cached.id, email: cached.email, isAdmin: cached.is_admin };
      } else {
        // Verificar que el usuario aún existe (solo si hay token)
        const { data: user, error } = await supabase
          .from('users')
          .select('id, email, is_admin')
          .eq('id', decoded.id)
          .single();
        if (!error && user) {
          CacheService.set(cacheKey, user, CACHE_TIMES.USER_DATA);
          req.user = { id: user.id, email: user.email, isAdmin: user.is_admin };
        }
      }
      // Si el usuario ya no existe, simplemente no asignamos req.user
      // El frontend deberá manejar esto cuando haga requests autenticados
    }

    next();
  } catch (error) {
    // Si el token es inválido o hay cualquier error, 
    // simplemente procedemos sin información de usuario
    next();
  }
};

export default {
  authenticate,
  requireAdmin,
  optionalAuth,
};
