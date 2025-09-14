import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';

import { log } from '../config';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../config/jwt';
import { config } from '../config/env';
import { supabase } from '../config/supabase';
import { RegisterDto, LoginDto, UpdateProfileDto } from '../dto/auth.dto';
import { AuthenticatedRequest } from '../middleware';
import { createError } from '../middleware/error.middleware';
import { CacheService } from '../services';
import { buildSingleResponse } from '../types/domain';
import { ErrorCode } from '../types/error-codes';

export const register = async (req: Request, res: Response): Promise<void> => {
  log.auth('Register attempt started', {
    action: 'REGISTER_ATTEMPT',
    email: req.body.email
  });

  const { first_name, last_name, email, password }: RegisterDto = req.body;

  try {
    // Verificar si el usuario ya existe usando Supabase API
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows found
      log.error('Error checking existing user', {
        action: 'REGISTER_CHECK_USER',
        email,
        error: checkError
      });
  throw createError.internal('Database error');
    }

    if (existingUser) {
      log.warn('Registration attempt with existing email', {
        action: 'REGISTER_EMAIL_EXISTS',
        email
      });
      res.status(400).json({
        success: false,
        error: {
          message: 'Email already registered',
          code: 'EMAIL_EXISTS'
        }
      });
      return;
    }

    // Hash de la contraseña
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Crear usuario usando Supabase API
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        first_name,
        last_name,
        email,
        password_hash: hashedPassword,
        is_admin: false
      })
      .select('id, email, first_name, last_name, is_admin, created_at')
      .single();    if (insertError) {
      log.error('Error creating user', {
        action: 'REGISTER_CREATE_USER',
        email,
        error: insertError
      });
  throw createError.internal('Failed to create user');
    }

    log.success('User registered successfully', {
      action: 'REGISTER_SUCCESS',
      userId: newUser.id,
      email: newUser.email
    });

    // Generar JWT
  const token = generateToken({ id: newUser.id, email: newUser.email, isAdmin: newUser.is_admin });

    res.status(201).json(buildSingleResponse({
      user: {
        id: newUser.id,
        email: newUser.email,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        is_admin: newUser.is_admin,
        created_at: newUser.created_at
      },
      token
    }, 'User registered successfully'));
  } catch (error) {
    log.error('Error in register controller', {
      action: 'REGISTER_ERROR',
      email: req.body.email,
      error
    });
    res.status(500).json({
      success: false,
      error: {
        message: 'Internal server error',
        code: 'SERVER_ERROR'
      }
    });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  log.auth('Login attempt started', {
    action: 'LOGIN_ATTEMPT',
    email: req.body.email
  });

  const { email, password }: LoginDto = req.body;

  try {
    // Buscar usuario por email usando Supabase API
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, first_name, last_name, password_hash, is_admin')
      .eq('email', email)
      .single();

    if (userError || !user) {
      log.warn('Login attempt with non-existent email', {
        action: 'LOGIN_USER_NOT_FOUND',
        email
      });
      res.status(401).json({
        success: false,
        error: {
          message: 'Invalid credentials',
          code: 'INVALID_CREDENTIALS'
        }
      });
      return;
    }

    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      log.warn('Login attempt with invalid password', {
        action: 'LOGIN_INVALID_PASSWORD',
        email,
        userId: user.id
      });
      res.status(401).json({
        success: false,
        error: {
          message: 'Invalid credentials',
          code: 'INVALID_CREDENTIALS'
        }
      });
      return;
    }

    log.success('User logged in successfully', {
      action: 'LOGIN_SUCCESS',
      userId: user.id,
      email: user.email,
      isAdmin: user.is_admin
    });

    // Obtener token_version
    const { data: versionRow } = await supabase.from('users').select('token_version').eq('id', user.id).single();
    const tokenVersion = versionRow?.token_version || 0;
    const token = generateToken({ id: user.id, email: user.email, isAdmin: user.is_admin });
    const refresh = generateRefreshToken(user.id, tokenVersion, config.jwt.refreshSecret, config.jwt.refreshExpireDays);

    res.status(200).json(buildSingleResponse({
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        is_admin: user.is_admin
      },
      token,
      refresh_token: refresh
    }, 'Login successful'));
  } catch (error) {
    log.error('Error in login controller', {
      action: 'LOGIN_ERROR',
      email: req.body.email,
      error
    });
    res.status(500).json({
      success: false,
      error: {
        message: 'Internal server error',
        code: 'SERVER_ERROR'
      }
    });
  }
};

export const refresh = async (req: Request, res: Response): Promise<void> => {
  const { refresh_token } = req.body || {};
  if (!refresh_token) {
    res.status(400).json({ success: false, error: { code: 'MISSING_REFRESH_TOKEN', message: 'Refresh token required' } });
    return;
  }
  try {
    const decoded = verifyRefreshToken(refresh_token, config.jwt.refreshSecret);
    // Obtener token_version actual
    const { data: user, error } = await supabase.from('users').select('id, email, is_admin, token_version').eq('id', decoded.sub).single();
    if (error || !user) {
      res.status(401).json({ success: false, error: { code: 'INVALID_REFRESH', message: 'Invalid refresh token' } });
      return;
    }
    if (user.token_version !== decoded.ver) {
      res.status(401).json({ success: false, error: { code: 'INVALID_REFRESH_VERSION', message: 'Refresh token revoked' } });
      return;
    }
    const access = generateToken({ id: user.id, email: user.email, isAdmin: user.is_admin });
    const newRefresh = generateRefreshToken(user.id, user.token_version, config.jwt.refreshSecret, config.jwt.refreshExpireDays);
    res.status(200).json(buildSingleResponse({ token: access, refresh_token: newRefresh }, 'Token refreshed'));
  } catch (e) {
    res.status(401).json({ success: false, error: { code: 'INVALID_REFRESH', message: 'Invalid refresh token' } });
  }
};

export const logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const invalidateAll = req.query.invalidate_all === 'true';
  if (!req.user) {
    res.status(401).json({ success: false, error: { code: 'AUTH_REQUIRED', message: 'Not authenticated' } });
    return;
  }
  try {
    if (invalidateAll) {
      const { data: row } = await supabase.from('users').select('token_version').eq('id', req.user.id).single();
      const next = (row?.token_version || 0) + 1;
      await supabase.from('users').update({ token_version: next }).eq('id', req.user.id);
    }
    res.status(200).json(buildSingleResponse({ invalidated: invalidateAll }, 'Logged out'));
  } catch (e) {
    res.status(500).json({ success: false, error: { code: 'LOGOUT_ERROR', message: 'Failed to logout' } });
  }
};

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  try {
    // Obtener perfil de usuario usando Supabase API
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, first_name, last_name, phone, is_admin, created_at, updated_at')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      throw createError.notFound('User not found', ErrorCode.USER_NOT_FOUND);
    }

    res.status(200).json(buildSingleResponse(user));
  } catch (error) {
    log.error('Error in getProfile controller', {
      action: 'GET_PROFILE_ERROR',
      userId: req.user?.id,
      error
    });
    throw error;
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  const { first_name, last_name, phone }: UpdateProfileDto = req.body;

  try {
    // Preparar datos para actualizar (solo campos que se proporcionaron)
    const updateData: any = {};
    if (first_name !== undefined) updateData.first_name = first_name;
    if (last_name !== undefined) updateData.last_name = last_name;
    if (phone !== undefined) updateData.phone = phone;

    // Solo continuar si hay datos para actualizar
    if (Object.keys(updateData).length === 0) {
      res.status(400).json({
        success: false,
        error: {
          message: 'No data provided for update',
          code: 'NO_UPDATE_DATA'
        }
      });
      return;
    }

    // Agregar timestamp de actualización
    updateData.updated_at = new Date().toISOString();

    // Actualizar usuario usando Supabase API
  const { data: updatedUser, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', req.user.id)
      .select('id, email, first_name, last_name, phone, is_admin, created_at, updated_at')
      .single();    if (error) {
      log.error('Error updating user profile', {
        action: 'UPDATE_PROFILE_ERROR',
        userId: req.user.id,
        error
      });
  throw createError.internal('Failed to update profile');
    }

  // Invalidate user auth cache
  CacheService.del(CacheService.generateKey('user_auth', req.user.id));
  log.success('Profile updated successfully', {
      action: 'UPDATE_PROFILE_SUCCESS',
      userId: req.user.id
    });

    res.status(200).json(buildSingleResponse(updatedUser, 'Profile updated successfully'));
  } catch (error) {
    log.error('Error in updateProfile controller', {
      action: 'UPDATE_PROFILE_ERROR',
      userId: req.user?.id,
      error
    });
    throw error;
  }
};
