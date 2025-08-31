import { Router, Request, Response, NextFunction } from 'express';
import { log } from '../config/logger';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto } from '../middleware/validation.middleware';
import { RegisterDto, LoginDto, UpdateProfileDto } from '../dto/auth.dto';
import * as authController from '../controllers/auth-supabase.controller';

const router = Router();

// Middleware de diagnóstico para rutas de autenticación
const authDebugMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  if (process.env.NODE_ENV === 'development') {
    log.debug('Auth route debug', {
      path: req.path,
      method: req.method,
      contentType: req.headers['content-type'],
      requestId: (req as any).requestId
    });
  }
  next();
};

// Usar middleware de validación y debug
router.post('/register', authDebugMiddleware, validateDto(RegisterDto), asyncHandler(authController.register));
router.post('/login', authDebugMiddleware, validateDto(LoginDto), asyncHandler(authController.login));

router.get('/me', authenticate, asyncHandler(authController.getProfile));
router.put('/me', authenticate, validateDto(UpdateProfileDto), asyncHandler(authController.updateProfile));

export default router;