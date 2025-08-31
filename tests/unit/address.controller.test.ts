import * as addressController from '../../src/controllers/address.controller';
import { createMockRequest, createMockResponse, mockUser } from '../mocks/express.mock';
import { mockClient, resetDatabaseMocks, mockTransaction } from '../mocks/database.mock';

// Mock del pool de base de datos
jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    connect: jest.fn().mockResolvedValue(mockClient),
    query: jest.fn(),
  },
}));

describe('Address Controller', () => {
  let mockReq: any;
  let mockRes: any;

  beforeEach(() => {
    resetDatabaseMocks();
    mockReq = createMockRequest({}, {}, {}, mockUser);
    mockRes = createMockResponse();
  });

  describe('getAddresses', () => {
    it('should return user addresses successfully', async () => {
      const mockAddresses = [
        {
          id: 1,
          name: 'Home',
          address_line1: '123 Main St',
          city: 'Test City',
          state: 'TS',
          postal_code: '12345',
          country: 'US',
          is_default: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      mockClient.query.mockResolvedValueOnce({ rows: mockAddresses });

      await addressController.getAddresses(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.arrayContaining([
            expect.objectContaining({
              id: 1,
              name: 'Home',
              is_default: true,
            }),
          ]),
        })
      );
    });

    it('should return empty array when no addresses exist', async () => {
      mockClient.query.mockResolvedValueOnce({ rows: [] });

      await addressController.getAddresses(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: [],
        })
      );
    });

    it('should throw error if user not authenticated', async () => {
      mockReq.user = null;

      await expect(addressController.getAddresses(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('getAddressById', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
    });

    it('should return address successfully', async () => {
      const mockAddress = {
        id: 1,
        user_id: 1,
        name: 'Home',
        address_line1: '123 Main St',
        city: 'Test City',
        state: 'TS',
        postal_code: '12345',
        country: 'US',
        is_default: true,
      };

      mockClient.query.mockResolvedValueOnce({ rows: [mockAddress] });

      await addressController.getAddressById(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            id: 1,
            name: 'Home',
            is_default: true,
          }),
        })
      );
    });

    it('should throw error for address not found', async () => {
      mockClient.query.mockResolvedValueOnce({ rows: [] });

      await expect(addressController.getAddressById(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error if address belongs to different user', async () => {
      const mockAddress = {
        id: 1,
        user_id: 999, // Different user
        name: 'Home',
      };

      mockClient.query.mockResolvedValueOnce({ rows: [mockAddress] });

      await expect(addressController.getAddressById(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('createAddress', () => {
    beforeEach(() => {
      mockReq.body = {
        name: 'Work',
        address_line1: '456 Office St',
        city: 'Business City',
        state: 'BC',
        postal_code: '67890',
        country: 'US',
        phone: '555-5678',
        is_default: false,
      };
    });

    it('should create address successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      const mockCreatedAddress = {
        id: 1,
        ...mockReq.body,
        user_id: 1,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockCreatedAddress] }) // Insert address
        .mockResolvedValueOnce(undefined); // COMMIT

      await addressController.createAddress(mockReq, mockRes);

      expect(beginMock).toHaveBeenCalled();
      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Address created successfully',
          data: expect.objectContaining({
            id: 1,
            name: 'Work',
            is_default: false,
          }),
        })
      );
    });

    it('should create first address as default', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockReq.body.is_default = true;

      const mockCreatedAddress = {
        id: 1,
        ...mockReq.body,
        user_id: 1,
        is_default: true,
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce(undefined) // Unset other defaults
        .mockResolvedValueOnce({ rows: [mockCreatedAddress] }) // Insert address
        .mockResolvedValueOnce(undefined); // COMMIT

      await addressController.createAddress(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });

    it('should throw error if user not authenticated', async () => {
      mockReq.user = null;

      await expect(addressController.createAddress(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('updateAddress', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
      mockReq.body = {
        name: 'Updated Home',
        address_line1: '789 New St',
      };
    });

    it('should update address successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      const mockExistingAddress = {
        id: 1,
        user_id: 1,
        name: 'Home',
        is_default: false,
      };

      const mockUpdatedAddress = {
        ...mockExistingAddress,
        ...mockReq.body,
        updated_at: new Date(),
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockExistingAddress] }) // Check existing address
        .mockResolvedValueOnce({ rows: [mockUpdatedAddress] }) // Update address
        .mockResolvedValueOnce(undefined); // COMMIT

      await addressController.updateAddress(mockReq, mockRes);

      expect(beginMock).toHaveBeenCalled();
      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Address updated successfully',
          data: expect.objectContaining({
            name: 'Updated Home',
          }),
        })
      );
    });

    it('should throw error for address not found', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No address found

      await expect(addressController.updateAddress(mockReq, mockRes)).rejects.toThrow();
    });

    it('should handle setting new default address', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockReq.body.is_default = true;

      const mockExistingAddress = {
        id: 1,
        user_id: 1,
        is_default: false,
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockExistingAddress] }) // Check existing address
        .mockResolvedValueOnce(undefined) // Unset other defaults
        .mockResolvedValueOnce({ rows: [{ ...mockExistingAddress, is_default: true }] }) // Update address
        .mockResolvedValueOnce(undefined); // COMMIT

      await addressController.updateAddress(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });

  describe('deleteAddress', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
    });

    it('should delete address successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      const mockAddress = {
        id: 1,
        is_default: false,
        name: 'Work',
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockAddress] }) // Check address exists
        .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // Check orders using address
        .mockResolvedValueOnce(undefined) // Delete address
        .mockResolvedValueOnce(undefined); // COMMIT

      await addressController.deleteAddress(mockReq, mockRes);

      expect(beginMock).toHaveBeenCalled();
      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Address deleted successfully',
        })
      );
    });

    it('should throw error for address not found', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No address found

      await expect(addressController.deleteAddress(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error if address is used in active orders', async () => {
      const mockAddress = {
        id: 1,
        is_default: false,
        name: 'Work',
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockAddress] }) // Check address exists
        .mockResolvedValueOnce({ rows: [{ count: '1' }] }); // Orders using address

      await expect(addressController.deleteAddress(mockReq, mockRes)).rejects.toThrow();
    });

    it('should set new default when deleting default address', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      const mockAddress = {
        id: 1,
        is_default: true,
        name: 'Home',
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockAddress] }) // Check address exists
        .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // Check orders using address
        .mockResolvedValueOnce(undefined) // Delete address
        .mockResolvedValueOnce(undefined) // Set new default
        .mockResolvedValueOnce(undefined); // COMMIT

      await addressController.deleteAddress(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });
});
