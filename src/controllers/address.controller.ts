import { Response } from 'express';

import { CreateAddressDto, UpdateAddressDto, AddressParamsDto } from '../dto/address.dto';
import { AuthenticatedRequest } from '../middleware';
import { createError } from '../middleware/error.middleware';
import { addressRepository } from '../repositories';
import { ErrorCode } from '../types/error-codes';

export const getAddresses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const data = await addressRepository.list(String(req.user.id));
  res.status(200).json({ success: true, data, meta: { total: data.length } });
};

export const createAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const addressData: CreateAddressDto = req.body;
  try {
    const data = await addressRepository.create(String(req.user.id), addressData as any);
    res.status(201).json({ success: true, data, message: 'Address created successfully' });
  } catch (e: any) {
    throw createError.badRequest(`Failed to create address: ${e.message}`);
  }
};

export const updateAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { id }: AddressParamsDto = req.params as any;
  const updateData: UpdateAddressDto = req.body;
  try {
    const data = await addressRepository.update(String(req.user.id), String(id), updateData as any);
    if (!data) throw createError.notFound('Address not found or you do not have permission to update it');
    res.status(200).json({ success: true, data, message: 'Address updated successfully' });
  } catch (e: any) {
    throw createError.badRequest(`Failed to update address: ${e.message}`);
  }
};

export const deleteAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { id }: AddressParamsDto = req.params as any;
  try {
    await addressRepository.delete(String(req.user.id), String(id));
    res.status(200).json({ success: true, message: 'Address deleted successfully' });
  } catch (e: any) {
    throw createError.badRequest(`Failed to delete address: ${e.message}`);
  }
};

export const getAddressById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { id }: AddressParamsDto = req.params as any;
  try {
    const data = await addressRepository.findById(String(req.user.id), String(id));
    if (!data) throw createError.notFound('Address not found');
    res.status(200).json({ success: true, data });
  } catch (e: any) {
    throw createError.notFound('Address not found');
  }
};

export const setDefaultAddress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { id }: AddressParamsDto = req.params as any;
  try {
    const data = await addressRepository.setDefault(String(req.user.id), String(id));
    if (!data) throw createError.notFound('Address not found or you do not have permission to modify it');
    res.status(200).json({ success: true, data, message: 'Default address updated successfully' });
  } catch (e: any) {
    throw createError.badRequest(`Failed to set default address: ${e.message}`);
  }
};