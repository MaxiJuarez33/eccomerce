import request from 'supertest';
import app from '../../src/app';
import { createTestUser, createTestProduct } from '../utils/test-helpers';
import { mockJWT, resetExternalMocks } from '../mocks/external.mock';
import { cartRepository } from '../../src/repositories';

// Mock cart repository (Supabase abstraction)
jest.mock('../../src/repositories', () => ({
  __esModule: true,
  cartRepository: {
    listItems: jest.fn(),
    addItem: jest.fn(),
    updateItemQuantity: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  }
}));

describe('Cart API Integration Tests', () => {
  const validToken = 'valid-jwt-token';
  const testUser = createTestUser();
  const testProduct = createTestProduct();

  beforeEach(() => {
    resetExternalMocks();
    (cartRepository.listItems as jest.Mock).mockReset();
    (cartRepository.addItem as jest.Mock).mockReset();
    (cartRepository.updateItemQuantity as jest.Mock).mockReset();
    (cartRepository.removeItem as jest.Mock).mockReset();
    (cartRepository.clear as jest.Mock).mockReset();

    mockJWT.verify.mockReturnValue({
      id: testUser.id.toString(),
      userId: testUser.id.toString(),
      email: testUser.email
    });
  });

  describe('GET /api/cart', () => {
    it('should return user cart successfully', async () => {
      (cartRepository.listItems as jest.Mock).mockResolvedValueOnce([]);

      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(expect.objectContaining({ success: true, data: expect.objectContaining({ items: [], total: 0 }) }));
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/api/cart');

  expect(response.status).toBe(401);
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

      (cartRepository.listItems as jest.Mock).mockResolvedValueOnce(cartItems.map(ci => ({
        id: ci.id,
        quantity: ci.quantity,
        products: { id: ci.product_id, name: ci.product_name, price: Number(ci.price), image_folder: 'test' }
      })));

      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.total).toBe(Number(testProduct.price) * 2);
    });
  });

  describe('POST /api/cart/items', () => {
    it('should add item to cart successfully', async () => {
      const requestBody = {
        product_id: testProduct.id,
        quantity: 2,
      };

      (cartRepository.addItem as jest.Mock).mockResolvedValueOnce({ id: 1, product_id: testProduct.id, quantity: 2 });

      const response = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(200); // Controller does not set 201 currently
      expect(response.body).toEqual(expect.objectContaining({ success: true, message: 'Item added to cart' }));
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
      expect(response.body).toEqual(expect.objectContaining({ success: false, error: expect.objectContaining({ code: 'VALIDATION_ERROR' }) }));
    });

    it('should return 404 for non-existent product', async () => {
      const requestBody = {
        product_id: 999,
        quantity: 1,
      };

      // Simulate repository throwing not found via error middleware shape
      (cartRepository.addItem as jest.Mock).mockImplementationOnce(() => { throw Object.assign(new Error('Product not found'), { statusCode: 404, code: 'PRODUCT_NOT_FOUND' }); });
      const response = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);
  expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/cart/items/:id', () => {
    it('should update cart item quantity successfully', async () => {
      const cartItemId = 1;
      const requestBody = { quantity: 3 };

      (cartRepository.updateItemQuantity as jest.Mock).mockResolvedValueOnce({ id: cartItemId, quantity: 3 });

      const response = await request(app)
        .put(`/api/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(expect.objectContaining({ success: true, message: 'Cart item updated' }));
    });

    it('should return 404 for non-existent cart item', async () => {
      const cartItemId = 999;
      const requestBody = { quantity: 3 };

      (cartRepository.updateItemQuantity as jest.Mock).mockResolvedValueOnce(null);
      const response = await request(app)
        .put(`/api/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .send(requestBody);
  expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/cart/items/:id', () => {
    it('should remove cart item successfully', async () => {
      const cartItemId = 1;

      (cartRepository.removeItem as jest.Mock).mockResolvedValueOnce(undefined);

      const response = await request(app)
        .delete(`/api/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(expect.objectContaining({ success: true, message: 'Item removed from cart' }));
    });
  });

  describe('DELETE /api/cart', () => {
    it('should clear cart successfully', async () => {
      (cartRepository.clear as jest.Mock).mockResolvedValueOnce(undefined);

      const response = await request(app)
        .delete('/api/cart')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(expect.objectContaining({ success: true, message: 'Cart cleared' }));
    });
  });
});
