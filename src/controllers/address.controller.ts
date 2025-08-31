import { Response } from 'express';
import { createError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { CreateAddressDto, UpdateAddressDto, AddressParamsDto } from '../dto/address.dto';
import { supabase } from '../config/supabase';
import { ApiResponse } from '../types';

export const getAddresses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  try {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw createError.internal(`Database error: ${error.message}`);
    }

    const response: ApiResponse = {
      success: true,
      data: data || [],
      meta: {
        total: data?.length || 0
      }
    };

    res.status(200).json(response);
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
    if (addressData.is_default) {
      await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', req.user.id);
    }

    const { data, error } = await supabase
      .from('addresses')
      .insert({
        ...addressData,
        user_id: req.user.id
      })
      .select()
      .single();

    if (error) {
      throw createError.badRequest(`Failed to create address: ${error.message}`);
    }

    const response: ApiResponse = {
      success: true,
      data: data,
      message: 'Address created successfully'
    };

    res.status(201).json(response);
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
    if (updateData.is_default) {
      await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', req.user.id)
        .neq('id', id);
    }

    const { data, error } = await supabase
      .from('addresses')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) {
      throw createError.badRequest(`Failed to update address: ${error.message}`);
    }

    if (!data) {
      throw createError.notFound('Address not found or you do not have permission to update it');
    }

    const response: ApiResponse = {
      success: true,
      data: data,
      message: 'Address updated successfully'
    };

    res.status(200).json(response);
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
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) {
      throw createError.badRequest(`Failed to delete address: ${error.message}`);
    }

    const response: ApiResponse = {
      success: true,
      message: 'Address deleted successfully'
    };

    res.status(200).json(response);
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
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (error || !data) {
      throw createError.notFound('Address not found');
    }

    const response: ApiResponse = {
      success: true,
      data: data
    };

    res.status(200).json(response);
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
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', req.user.id);

    // Then set the specified address as default
    const { data, error } = await supabase
      .from('addresses')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) {
      throw createError.badRequest(`Failed to set default address: ${error.message}`);
    }

    if (!data) {
      throw createError.notFound('Address not found or you do not have permission to modify it');
    }

    const response: ApiResponse = {
      success: true,
      data: data,
      message: 'Default address updated successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    throw error;
  }
};