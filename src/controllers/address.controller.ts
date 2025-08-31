import { Response } from 'express';
import { createError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../middleware';
import { CreateAddressDto, UpdateAddressDto, AddressParamsDto } from '../dto/address.dto';
import { supabase, log } from '../config';
import { addressRepository } from '../repositories';
import { ApiResponse } from '../types';

export const getAddresses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  try {
  const data = await addressRepository.list(String(req.user.id));
  res.status(200).json({ success: true, data, meta: { total: data.length } });
  } catch (error) {
    throw error;
  }
};

export const createAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const addressData: CreateAddressDto = req.body;

  try {
    // If this is set as default, update other addresses to not be default
    try {
      const data = await addressRepository.create(String(req.user.id), addressData as any);
      res.status(201).json({ success: true, data, message: 'Address created successfully' });
    } catch (e: any) {
      throw createError.badRequest(`Failed to create address: ${e.message}`);
    }
  } catch (error) {
    throw error;
  }
};

export const updateAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { id }: AddressParamsDto = req.params as any;
  const updateData: UpdateAddressDto = req.body;

  try {
    // If this is set as default, update other addresses to not be default
    try {
  const data = await addressRepository.update(String(req.user.id), String(id), updateData as any);
      if (!data) throw createError.notFound('Address not found or you do not have permission to update it');
      res.status(200).json({ success: true, data, message: 'Address updated successfully' });
    } catch (e: any) {
      throw createError.badRequest(`Failed to update address: ${e.message}`);
    }
  } catch (error) {
    throw error;
  }
};

export const deleteAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { id }: AddressParamsDto = req.params as any;

  try {
    try {
  await addressRepository.delete(String(req.user.id), String(id));
      res.status(200).json({ success: true, message: 'Address deleted successfully' });
    } catch (e: any) {
      throw createError.badRequest(`Failed to delete address: ${e.message}`);
    }
  } catch (error) {
    throw error;
  }
};

export const getAddressById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { id }: AddressParamsDto = req.params as any;

  try {
    try {
  const data = await addressRepository.findById(String(req.user.id), String(id));
      if (!data) throw createError.notFound('Address not found');
      res.status(200).json({ success: true, data });
    } catch (e: any) {
      throw createError.notFound('Address not found');
    }
  } catch (error) {
    throw error;
  }
};

export const setDefaultAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { id }: AddressParamsDto = req.params as any;

  try {
    // First, unset all default addresses for this user
    try {
  const data = await addressRepository.setDefault(String(req.user.id), String(id));
      if (!data) throw createError.notFound('Address not found or you do not have permission to modify it');
      res.status(200).json({ success: true, data, message: 'Default address updated successfully' });
    } catch (e: any) {
      throw createError.badRequest(`Failed to set default address: ${e.message}`);
    }
  } catch (error) {
    throw error;
  }
};