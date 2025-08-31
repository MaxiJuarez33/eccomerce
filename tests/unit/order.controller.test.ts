import * as orderController from '../../src/controllers/order.controller';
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

describe('Order Controller', () => {
  let mockReq: any;
  let mockRes: any;

  beforeEach(() => {
    resetDatabaseMocks();
    mockReq = createMockRequest({}, {}, {}, mockUser);
    mockRes = createMockResponse();
  });

  describe('getOrders', () => {
    it('should return user orders successfully', async () => {
      const mockOrders = [
        {
          id: 1,
          status: 'pending',
          total_amount: '99.99',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      mockClient.query.mockResolvedValueOnce({ rows: mockOrders });

      await orderController.getOrders(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.arrayContaining([
            expect.objectContaining({
              id: 1,
              status: 'pending',
              total_amount: 99.99,
            }),
          ]),
        })
      );
    });

    it('should return empty array when no orders exist', async () => {
      mockClient.query.mockResolvedValueOnce({ rows: [] });

      await orderController.getOrders(mockReq, mockRes);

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

      await expect(orderController.getOrders(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('getOrderById', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
    });

    it('should return order details successfully', async () => {
      const mockOrder = {
        id: 1,
        user_id: 1,
        status: 'pending',
        total_amount: '99.99',
        shipping_address_id: 1,
        created_at: new Date(),
        updated_at: new Date(),
        shipping_name: 'John Doe',
        shipping_address_line1: '123 Main St',
        shipping_city: 'Test City',
        shipping_state: 'TS',
        shipping_postal_code: '12345',
        shipping_country: 'US',
        shipping_phone: '555-1234',
      };

      const mockOrderItems = [
        {
          id: 1,
          product_id: 1,
          quantity: 2,
          price_at_time: '49.99',
          product_name: 'Test Product',
          product_slug: 'test-product',
          product_image: 'test.jpg',
        },
      ];

      mockClient.query
        .mockResolvedValueOnce({ rows: [mockOrder] }) // Order query
        .mockResolvedValueOnce({ rows: mockOrderItems }) // Order items query
        .mockResolvedValueOnce({ rows: [] }); // Payment query

      await orderController.getOrderById(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            id: 1,
            status: 'pending',
            total_amount: 99.99,
            items: expect.arrayContaining([
              expect.objectContaining({
                quantity: 2,
                price_at_time: 49.99,
                total: 99.98,
              }),
            ]),
            shipping_address: expect.objectContaining({
              name: 'John Doe',
              address_line1: '123 Main St',
            }),
          }),
        })
      );
    });

    it('should throw error for order not found', async () => {
      mockClient.query.mockResolvedValueOnce({ rows: [] });

      await expect(orderController.getOrderById(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error if order belongs to different user', async () => {
      const mockOrder = {
        id: 1,
        user_id: 999, // Different user
        status: 'pending',
        total_amount: '99.99',
      };

      mockClient.query.mockResolvedValueOnce({ rows: [mockOrder] });

      await expect(orderController.getOrderById(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('createOrder', () => {
    beforeEach(() => {
      mockReq.body = {
        shipping_address_id: 1,
        billing_address_id: 1,
        notes: 'Test order',
      };
    });

    it('should create order successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      const mockCartItems = [
        {
          product_id: 1,
          quantity: 2,
          name: 'Test Product',
          price: '49.99',
          stock_quantity: 100,
        },
      ];

      const mockOrder = {
        id: 1,
        status: 'pending',
        total_amount: '99.98',
        created_at: new Date(),
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Shipping address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Billing address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart query
        .mockResolvedValueOnce({ rows: mockCartItems }) // Cart items query
        .mockResolvedValueOnce({ rows: [mockOrder] }) // Order creation
        .mockResolvedValueOnce(undefined) // Order items creation
        .mockResolvedValueOnce(undefined) // Stock update
        .mockResolvedValueOnce(undefined) // Clear cart
        .mockResolvedValueOnce(undefined); // COMMIT

      await orderController.createOrder(mockReq, mockRes);

      expect(beginMock).toHaveBeenCalled();
      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Order created successfully',
          data: expect.objectContaining({
            order_id: 1,
            status: 'pending',
            total_amount: 99.98,
          }),
        })
      );
    });

    it('should throw error for invalid shipping address', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No shipping address found

      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error for empty cart', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Shipping address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Billing address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart query
        .mockResolvedValueOnce({ rows: [] }); // Empty cart items

      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error for insufficient stock', async () => {
      const mockCartItems = [
        {
          product_id: 1,
          quantity: 5,
          name: 'Test Product',
          price: '49.99',
          stock_quantity: 2, // Insufficient stock
        },
      ];

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Shipping address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Billing address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart query
        .mockResolvedValueOnce({ rows: mockCartItems }); // Cart items with insufficient stock

      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error if cart not found', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Shipping address validation
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Billing address validation
        .mockResolvedValueOnce({ rows: [] }); // No cart found

      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('cancelOrder', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
    });

    it('should cancel order successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      const mockOrder = {
        id: 1,
        user_id: 1,
        status: 'pending',
      };

      const mockOrderItems = [
        {
          product_id: 1,
          quantity: 2,
        },
      ];

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockOrder] }) // Order query
        .mockResolvedValueOnce({ rows: mockOrderItems }) // Order items query
        .mockResolvedValueOnce(undefined) // Update order status
        .mockResolvedValueOnce(undefined) // Restore stock
        .mockResolvedValueOnce(undefined); // COMMIT

      await orderController.cancelOrder(mockReq, mockRes);

      expect(beginMock).toHaveBeenCalled();
      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Order cancelled successfully',
        })
      );
    });

    it('should throw error for order not found', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No order found

      await expect(orderController.cancelOrder(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error for order that cannot be cancelled', async () => {
      const mockOrder = {
        id: 1,
        user_id: 1,
        status: 'delivered', // Cannot cancel delivered orders
      };

      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [mockOrder] }); // Order query

      await expect(orderController.cancelOrder(mockReq, mockRes)).rejects.toThrow();
    });
  });
});
