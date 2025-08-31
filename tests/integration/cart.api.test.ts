import request from 'supertest';
import app from '../../src/app';
import { createTestUser, createTestProduct, createTestAddress } from '../utils/test-helpers';
import { mockJWT, mockBcrypt, resetExternalMocks } from '../mocks/external.mock';

// Mock database
const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    connect: jest.fn().mockResolvedValue(mockClient),
    query: jest.fn(),
  },
}));

describe('Cart API Integration Tests', () => {
  const validToken = 'valid-jwt-token';
  const testUser = createTestUser();
  const testProduct = createTestProduct();

  beforeEach(() => {
    resetExternalMocks();
    mockClient.query.mockReset();
    
    // Setup default JWT verification
    mockJWT.verify.mockReturnValue({ 
      id: testUser.id.toString(), 
      userId: testUser.id.toString(),
      email: testUser.email 
    });
    
    // Setup default user lookup
    mockClient.query.mockResolvedValue({ rows: [testUser] });
  });

  describe('GET /api/cart', () => {
    it('should return user cart successfully', async () => {
      // Mock cart and cart items queries
      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart lookup/creation
        .mockResolvedValueOnce({ rows: [] }); // Empty cart items

      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(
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

    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/api/cart');

      expect(response.status).toBe(401);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: false,
          error: 'AUTH_REQUIRED',
        })
      );
    });

    it('should return cart with items', async () => {
      const cartItems = [
        {
          id: 1,
          quantity: 2,
          product_id: testProduct.id,
          product_name: testProduct.name,
          price: testProduct.price.toString(),
          stock_quantity: testProduct.stock_quantity,
          product_slug: 'test-product',
          image_url: 'test.jpg',
        },
      ];

      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart
        .mockResolvedValueOnce({ rows: cartItems }); // Cart items

      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.summary.total_items).toBe(2);
    });
  });

  describe('POST /api/cart/items', () => {
    it('should add item to cart successfully', async () => {
      const requestBody = {
        product_id: testProduct.id,
        quantity: 2,
      };

      // Mock the sequence of database calls
      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce(undefined) // BEGIN transaction
        .mockResolvedValueOnce({ rows: [testProduct] }) // Product lookup
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart creation
        .mockResolvedValueOnce({ rows: [] }) // Check existing item
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Insert new item
        .mockResolvedValueOnce(undefined); // COMMIT

      const response = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(201);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: true,
          message: 'Product added to cart successfully',
        })
      );
    });

    it('should return 400 for invalid data', async () => {
      const requestBody = {
        product_id: -1, // Invalid
        quantity: 0,    // Invalid
      };

      const response = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(400);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: false,
          error: 'VALIDATION_ERROR',
        })
      );
    });

    it('should return 404 for non-existent product', async () => {
      const requestBody = {
        product_id: 999,
        quantity: 1,
      };

      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce(undefined) // BEGIN transaction
        .mockResolvedValueOnce({ rows: [] }); // Product not found

      const response = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(404);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: false,
          error: 'PRODUCT_NOT_FOUND',
        })
      );
    });
  });

  describe('PUT /api/cart/items/:id', () => {
    it('should update cart item quantity successfully', async () => {
      const cartItemId = 1;
      const requestBody = { quantity: 3 };

      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce(undefined) // BEGIN transaction
        .mockResolvedValueOnce({ 
          rows: [{ 
            id: cartItemId, 
            quantity: 2, 
            product_id: testProduct.id,
            product_name: testProduct.name,
            stock_quantity: testProduct.stock_quantity 
          }] 
        }) // Cart item lookup
        .mockResolvedValueOnce(undefined) // Update quantity
        .mockResolvedValueOnce(undefined); // COMMIT

      const response = await request(app)
        .put(`/api/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: true,
          message: 'Cart item updated successfully',
        })
      );
    });

    it('should return 404 for non-existent cart item', async () => {
      const cartItemId = 999;
      const requestBody = { quantity: 3 };

      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce(undefined) // BEGIN transaction
        .mockResolvedValueOnce({ rows: [] }); // Cart item not found

      const response = await request(app)
        .put(`/api/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(404);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: false,
          error: 'CART_ITEM_NOT_FOUND',
        })
      );
    });
  });

  describe('DELETE /api/cart/items/:id', () => {
    it('should remove cart item successfully', async () => {
      const cartItemId = 1;

      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce(undefined) // BEGIN transaction
        .mockResolvedValueOnce({ 
          rows: [{ 
            id: cartItemId, 
            product_name: testProduct.name 
          }] 
        }) // Cart item lookup
        .mockResolvedValueOnce(undefined) // Delete item
        .mockResolvedValueOnce(undefined); // COMMIT

      const response = await request(app)
        .delete(`/api/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: true,
          message: 'Item removed from cart successfully',
        })
      );
    });
  });

  describe('DELETE /api/cart', () => {
    it('should clear cart successfully', async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [testUser] }) // User auth
        .mockResolvedValueOnce(undefined) // BEGIN transaction
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Cart lookup
        .mockResolvedValueOnce(undefined) // Delete items
        .mockResolvedValueOnce(undefined); // COMMIT

      const response = await request(app)
        .delete('/api/cart')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: true,
          message: 'Cart cleared successfully',
        })
      );
    });
  });
});
