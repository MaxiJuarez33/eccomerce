import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto } from '../middleware/validation.middleware';
import { RegisterDto, LoginDto, UpdateProfileDto } from '../dto/auth.dto';
import * as authController from '../controllers/auth-supabase.controller';

const router = Router();

// Middleware de diagnóstico para rutas de autenticación
const authDebugMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  console.log('Auth Route Debug:');
  console.log('Headers:', req.headers);
  console.log('Content-Type:', req.headers['content-type']);
  console.log('Body:', req.body);
  next();
};

// Usar middleware de validación y debug
router.post('/register', authDebugMiddleware, validateDto(RegisterDto), asyncHandler(authController.register));
router.post('/login', authDebugMiddleware, validateDto(LoginDto), asyncHandler(authController.login));

router.get('/me', authenticate, asyncHandler(authController.getProfile));
router.put('/me', authenticate, validateDto(UpdateProfileDto), asyncHandler(authController.updateProfile));

export default router;