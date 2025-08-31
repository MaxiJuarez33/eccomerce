import { Router, Request, Response, NextFunction } from 'express';
import { log } from '../config';
import { authenticate } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto } from '../middleware/validation.middleware';
import { RegisterDto, LoginDto, UpdateProfileDto } from '../dto/auth.dto';
import * as authController from '../controllers/auth-supabase.controller';

const router = Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 6 }
 *               name: { type: string }
 *     responses:
 *       201:
 *         description: User registered
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already exists
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login and obtain JWT
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Authenticated
 *       401:
 *         description: Invalid credentials
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Profile data
 *       401:
 *         description: Unauthorized
 *   put:
 *     tags: [Auth]
 *     summary: Update current user profile
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *     responses:
 *       200:
 *         description: Updated
 *       401:
 *         description: Unauthorized
 */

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