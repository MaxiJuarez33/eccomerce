import { Request, Response, NextFunction } from "express";
import { verifyToken, extractTokenFromHeader } from "../config/jwt";
import { createError } from "./error.middleware";
import { supabase } from "../config/supabase";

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
      throw createError.unauthorized("Access token required", "TOKEN_MISSING");
    }

    const decoded = verifyToken(token);
    
    // 🔥 VALIDACIÓN CRÍTICA: Verificar que el usuario aún existe
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, is_admin')
      .eq('id', decoded.id)
      .single();

    if (error || !user) {
      throw createError.unauthorized("User account no longer exists", "USER_NOT_FOUND");
    }

    // Actualizar datos del usuario desde la DB (por si cambió el rol de admin)
    req.user = {
      id: user.id,
      email: user.email,
      isAdmin: user.is_admin
    };
    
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
      createError.unauthorized("Authentication required", "AUTH_REQUIRED")
    );
  }
  if (!req.user.isAdmin) {
    return next(
      createError.forbidden("Admin access required", "ADMIN_REQUIRED")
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
      
      // Verificar que el usuario aún existe (solo si hay token)
      const { data: user, error } = await supabase
        .from('users')
        .select('id, email, is_admin')
        .eq('id', decoded.id)
        .single();

      // Solo asignar usuario si existe y no hay error
      if (!error && user) {
        req.user = {
          id: user.id,
          email: user.email,
          isAdmin: user.is_admin
        };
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
