import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase';
import { createError } from '../middleware/error.middleware';
import { RegisterDto, LoginDto, UpdateProfileDto } from '../dto/auth.dto';
import { ApiResponse } from '../types';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { log } from '../config/logger';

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
      throw createError.internal('Database error', 'DB_ERROR');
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
      throw createError.internal('Failed to create user', 'USER_CREATE_ERROR');
    }

    log.success('User registered successfully', {
      action: 'REGISTER_SUCCESS',
      userId: newUser.id,
      email: newUser.email
    });

    // Generar JWT
    const token = jwt.sign(
      { 
        id: newUser.id, 
        email: newUser.email,
        isAdmin: newUser.is_admin 
      },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    const response: ApiResponse = {
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          first_name: newUser.first_name,
          last_name: newUser.last_name,
          is_admin: newUser.is_admin,
          created_at: newUser.created_at
        },
        token
      }
    };

    res.status(201).json(response);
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

    // Generar JWT
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email,
        isAdmin: user.is_admin 
      },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    const response: ApiResponse = {
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          is_admin: user.is_admin
        },
        token
      }
    };

    res.status(200).json(response);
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

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  try {
    // Obtener perfil de usuario usando Supabase API
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, first_name, last_name, phone, is_admin, created_at, updated_at')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      throw createError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const response: ApiResponse = {
      success: true,
      data: user
    };

    res.status(200).json(response);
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
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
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
      throw createError.internal('Failed to update profile', 'UPDATE_ERROR');
    }

    log.success('Profile updated successfully', {
      action: 'UPDATE_PROFILE_SUCCESS',
      userId: req.user.id
    });

    const response: ApiResponse = {
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser
    };

    res.status(200).json(response);
  } catch (error) {
    log.error('Error in updateProfile controller', {
      action: 'UPDATE_PROFILE_ERROR',
      userId: req.user?.id,
      error
    });
    throw error;
  }
};
