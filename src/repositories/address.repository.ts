import { supabase, log } from '../config';

export interface AddressCreateInput {
  address_line1: string; city: string; state: string; postal_code?: string; country?: string; is_default?: boolean; [k: string]: any;
}
export interface AddressUpdateInput extends Partial<AddressCreateInput> {}

export class AddressRepository {
  async list(userId: string) {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new Error(`Error listing addresses: ${error.message}`);
    return data || [];
  }

  async create(userId: string, input: AddressCreateInput) {
    if (input.is_default) {
      await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId);
    }
    const { data, error } = await supabase
      .from('addresses')
      .insert({ ...input, user_id: userId })
      .select()
      .single();
    if (error) throw new Error(`Error creating address: ${error.message}`);
    log.success('Address created', { module: 'address', userId, addressId: data?.id });
    return data;
  }

  async update(userId: string, id: string, input: AddressUpdateInput) {
    if (input.is_default) {
      await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId).neq('id', id);
    }
    const { data, error } = await supabase
      .from('addresses')
      .update(input)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw new Error(`Error updating address: ${error.message}`);
    return data;
  }

  async delete(userId: string, id: string) {
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(`Error deleting address: ${error.message}`);
  }

  async findById(userId: string, id: string) {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();
    if (error) throw new Error(`Error fetching address: ${error.message}`);
    return data;
  }

  async setDefault(userId: string, id: string) {
    await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId);
    const { data, error } = await supabase
      .from('addresses')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw new Error(`Error setting default address: ${error.message}`);
    return data;
  }
}

export const addressRepository = new AddressRepository();