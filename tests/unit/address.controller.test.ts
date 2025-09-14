import * as addressController from '../../src/controllers/address.controller';
import { createMockRequest, createMockResponse, mockUser } from '../mocks/express.mock';
import { addressRepository } from '../../src/repositories';

jest.mock('../../src/repositories', () => ({
  __esModule: true,
  addressRepository: {
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findById: jest.fn(),
    setDefault: jest.fn(),
  }
}));

describe('Address Controller', () => {
  let mockReq: any;
  let mockRes: any;

  beforeEach(() => {
    mockReq = createMockRequest({}, {}, {}, mockUser);
    mockRes = createMockResponse();
    (addressRepository.list as jest.Mock).mockReset();
    (addressRepository.create as jest.Mock).mockReset();
    (addressRepository.update as jest.Mock).mockReset();
    (addressRepository.delete as jest.Mock).mockReset();
    (addressRepository.findById as jest.Mock).mockReset();
    (addressRepository.setDefault as jest.Mock).mockReset();
  });

  describe('getAddresses', () => {
    it('returns addresses with meta', async () => {
      const items = [{ id: 1, name: 'Home', is_default: true }];
      (addressRepository.list as jest.Mock).mockResolvedValueOnce(items);
      await addressController.getAddresses(mockReq, mockRes);
      expect(addressRepository.list).toHaveBeenCalledWith(String(mockUser.id));
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({ success: true, data: items, meta: { total: 1 } });
    });

    it('returns empty array with meta total 0', async () => {
      (addressRepository.list as jest.Mock).mockResolvedValueOnce([]);
      await addressController.getAddresses(mockReq, mockRes);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({ success: true, data: [], meta: { total: 0 } });
    });

    it('throws if unauthenticated', async () => {
      mockReq.user = null;
      await expect(addressController.getAddresses(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('getAddressById', () => {
    beforeEach(() => { mockReq.params = { id: '10' }; });

    it('returns address', async () => {
      const addr = { id: 10, user_id: mockUser.id, name: 'Office', is_default: false };
      (addressRepository.findById as jest.Mock).mockResolvedValueOnce(addr);
      await addressController.getAddressById(mockReq, mockRes);
      expect(addressRepository.findById).toHaveBeenCalledWith(String(mockUser.id), '10');
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({ success: true, data: addr });
    });

    it('throws not found when repo returns null', async () => {
      (addressRepository.findById as jest.Mock).mockResolvedValueOnce(null);
      await expect(addressController.getAddressById(mockReq, mockRes)).rejects.toThrow('Address not found');
    });
  });

  describe('createAddress', () => {
    beforeEach(() => { mockReq.body = { name: 'New', address_line1: 'X', city: 'C', state: 'S', postal_code: '000', country: 'AR', is_default: false }; });

    it('creates address', async () => {
      const created = { id: 1, ...mockReq.body, user_id: mockUser.id };
      (addressRepository.create as jest.Mock).mockResolvedValueOnce(created);
      await addressController.createAddress(mockReq, mockRes);
      expect(addressRepository.create).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith({ success: true, data: created, message: 'Address created successfully' });
    });

    it('creates default address when is_default true', async () => {
      mockReq.body.is_default = true;
      const created = { id: 2, ...mockReq.body, user_id: mockUser.id, is_default: true };
      (addressRepository.create as jest.Mock).mockResolvedValueOnce(created);
      await addressController.createAddress(mockReq, mockRes);
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });

    it('throws if repo fails', async () => {
      (addressRepository.create as jest.Mock).mockRejectedValueOnce(new Error('boom'));
      await expect(addressController.createAddress(mockReq, mockRes)).rejects.toThrow('Failed to create address: boom');
    });

    it('throws if unauthenticated', async () => {
      mockReq.user = null;
      await expect(addressController.createAddress(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('updateAddress', () => {
    beforeEach(() => { mockReq.params = { id: '5' }; mockReq.body = { name: 'Updated' }; });

    it('updates address', async () => {
      const updated = { id: 5, user_id: mockUser.id, name: 'Updated' };
      (addressRepository.update as jest.Mock).mockResolvedValueOnce(updated);
      await addressController.updateAddress(mockReq, mockRes);
      expect(addressRepository.update).toHaveBeenCalledWith(String(mockUser.id), '5', mockReq.body);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({ success: true, data: updated, message: 'Address updated successfully' });
    });

    it('throws not found when update returns null', async () => {
      (addressRepository.update as jest.Mock).mockResolvedValueOnce(null);
      await expect(addressController.updateAddress(mockReq, mockRes)).rejects.toThrow('Failed to update address: Address not found or you do not have permission to update it');
    });

    it('updates default flag', async () => {
      mockReq.body.is_default = true;
      const updated = { id: 5, user_id: mockUser.id, is_default: true };
      (addressRepository.update as jest.Mock).mockResolvedValueOnce(updated);
      await addressController.updateAddress(mockReq, mockRes);
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('throws if unauthenticated', async () => {
      mockReq.user = null;
      await expect(addressController.updateAddress(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('deleteAddress', () => {
    beforeEach(() => { mockReq.params = { id: '3' }; });

    it('deletes address', async () => {
      (addressRepository.delete as jest.Mock).mockResolvedValueOnce(undefined);
      await addressController.deleteAddress(mockReq, mockRes);
      expect(addressRepository.delete).toHaveBeenCalledWith(String(mockUser.id), '3');
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({ success: true, message: 'Address deleted successfully' });
    });

    it('throws not found error (wrapped)', async () => {
      (addressRepository.delete as jest.Mock).mockRejectedValueOnce(new Error('Address not found'));
      await expect(addressController.deleteAddress(mockReq, mockRes)).rejects.toThrow('Failed to delete address: Address not found');
    });

    it('throws in-use error (wrapped)', async () => {
      (addressRepository.delete as jest.Mock).mockRejectedValueOnce(new Error('Address in use'));
      await expect(addressController.deleteAddress(mockReq, mockRes)).rejects.toThrow('Failed to delete address: Address in use');
    });

    it('throws if unauthenticated', async () => {
      mockReq.user = null;
      await expect(addressController.deleteAddress(mockReq, mockRes)).rejects.toThrow();
    });
  });
});
