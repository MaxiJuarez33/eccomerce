import * as cartController from '../../src/controllers/cart.controller';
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

describe('Cart Controller', () => {
  let mockReq: any;
  let mockRes: any;

  beforeEach(() => {
    resetDatabaseMocks();
    mockReq = createMockRequest({}, {}, {}, mockUser);
    mockRes = createMockResponse();
  });

  describe('getCart', () => {
    it('should return user cart successfully', async () => {
      // Mock del cart ID
      mockClient.query
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart creation/retrieval
        .mockResolvedValueOnce({ rows: [] }); // Cart items query

      await cartController.getCart(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            cart_id: 1,
            items: [],
            summary: expect.objectContaining({
              total_items: 0,
              total: 0,
            }),
          }),
        })
      );
    });

    it('should create new cart if none exists', async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // No existing cart
        .mockResolvedValueOnce({ rows: [{ id: 2 }] }) // New cart creation
        .mockResolvedValueOnce({ rows: [] }); // Cart items query

      await cartController.getCart(mockReq, mockRes);

      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('should throw error if user not authenticated', async () => {
      mockReq.user = null;

      await expect(cartController.getCart(mockReq, mockRes)).rejects.toThrow();
    });

    it('should return cart with items and correct totals', async () => {
      const mockCartItems = [
        {
          id: 1,
          quantity: 2,
          product_id: 1,
          product_name: 'Test Product',
          price: '10.50',
          stock_quantity: 100,
          product_slug: 'test-product',
          image_url: 'test.jpg',
        },
      ];

      mockClient.query
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart ID
        .mockResolvedValueOnce({ rows: mockCartItems }); // Cart items

      await cartController.getCart(mockReq, mockRes);

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            items: expect.arrayContaining([
              expect.objectContaining({
                quantity: 2,
                item_total: 21.00,
              }),
            ]),
            summary: expect.objectContaining({
              total_items: 2,
              total: 21.00,
            }),
          }),
        })
      );
    });
  });

  describe('addToCart', () => {
    beforeEach(() => {
      mockReq.body = { product_id: 1, quantity: 2 };
    });

    it('should add new product to cart successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1, name: 'Test Product', price: '10.50', stock_quantity: 100 }] }) // Product query
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart creation
        .mockResolvedValueOnce({ rows: [] }) // Check existing item
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Insert new item
        .mockResolvedValueOnce(undefined); // COMMIT

      await cartController.addToCart(mockReq, mockRes);

      expect(beginMock).toHaveBeenCalled();
      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Product added to cart successfully',
        })
      );
    });

    it('should update existing item quantity', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1, name: 'Test Product', price: '10.50', stock_quantity: 100 }] }) // Product query
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart ID
        .mockResolvedValueOnce({ rows: [{ id: 1, quantity: 1 }] }) // Existing item
        .mockResolvedValueOnce(undefined) // Update quantity
        .mockResolvedValueOnce(undefined); // COMMIT

      await cartController.addToCart(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('should throw error for insufficient stock', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1, stock_quantity: 1 }] }); // Product with low stock

      await expect(cartController.addToCart(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error for non-existent product', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No product found

      await expect(cartController.addToCart(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('updateCartItem', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
      mockReq.body = { quantity: 3 };
    });

    it('should update cart item quantity successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1, quantity: 2, product_id: 1, product_name: 'Test Product', stock_quantity: 100 }] }) // Cart item query
        .mockResolvedValueOnce(undefined) // Update quantity
        .mockResolvedValueOnce(undefined); // COMMIT

      await cartController.updateCartItem(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Cart item updated successfully',
        })
      );
    });

    it('should throw error for cart item not found', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No cart item found

      await expect(cartController.updateCartItem(mockReq, mockRes)).rejects.toThrow();
    });

    it('should throw error for insufficient stock', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1, stock_quantity: 2 }] }); // Item with insufficient stock

      mockReq.body.quantity = 5;

      await expect(cartController.updateCartItem(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('removeFromCart', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
    });

    it('should remove cart item successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1, product_name: 'Test Product' }] }) // Cart item query
        .mockResolvedValueOnce(undefined) // Delete item
        .mockResolvedValueOnce(undefined); // COMMIT

      await cartController.removeFromCart(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Item removed from cart successfully',
        })
      );
    });

    it('should throw error for cart item not found', async () => {
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // No cart item found

      await expect(cartController.removeFromCart(mockReq, mockRes)).rejects.toThrow();
    });
  });

  describe('clearCart', () => {
    it('should clear cart successfully', async () => {
      const { beginMock, commitMock } = mockTransaction();
      
      mockClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart query
        .mockResolvedValueOnce(undefined) // Delete items
        .mockResolvedValueOnce(undefined); // COMMIT

      await cartController.clearCart(mockReq, mockRes);

      expect(commitMock).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Cart cleared successfully',
        })
      );
    });
  });
});
