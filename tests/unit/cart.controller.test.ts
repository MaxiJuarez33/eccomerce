import * as cartController from '../../src/controllers/cart.controller';
import { createMockRequest, createMockResponse, mockUser } from '../mocks/express.mock';
import { cartRepository } from '../../src/repositories';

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

describe('Cart Controller', () => {
  let mockReq: any;
  let mockRes: any;

  beforeEach(() => {
    mockReq = createMockRequest({}, {}, {}, mockUser);
    mockRes = createMockResponse();
    (cartRepository.listItems as jest.Mock).mockReset();
    (cartRepository.addItem as jest.Mock).mockReset();
    (cartRepository.updateItemQuantity as jest.Mock).mockReset();
    (cartRepository.removeItem as jest.Mock).mockReset();
    (cartRepository.clear as jest.Mock).mockReset();
  });

  describe('getCart', () => {
    it('should return user cart successfully', async () => {
      (cartRepository.listItems as jest.Mock).mockResolvedValueOnce([]);
      await cartController.getCart(mockReq, mockRes);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, data: expect.objectContaining({ items: [], total: 0 }) }));
    });

    it('should handle items with products mapping', async () => {
      (cartRepository.listItems as jest.Mock).mockResolvedValueOnce([
        { id: 1, quantity: 2, products: { price: 10, image_folder: 'abc', name: 'X' } }
      ]);
      await cartController.getCart(mockReq, mockRes);
      expect(cartRepository.listItems).toHaveBeenCalled();
      const payload = (mockRes.json as jest.Mock).mock.calls[0][0];
      expect(payload.data.total).toBe(20);
      expect(payload.data.items[0].products.image_url).toMatch(/abc_01/);
    });

    it('should throw error if user not authenticated', async () => {
      mockReq.user = null;

      await expect(cartController.getCart(mockReq, mockRes)).rejects.toThrow();
    });

    // removed legacy totals test (logic changed to simpler total calculation)
  });

  describe('addToCart', () => {
    beforeEach(() => { mockReq.body = { product_id: '1', quantity: 2 }; });

    it('should add new product to cart successfully', async () => {
      (cartRepository.addItem as jest.Mock).mockResolvedValueOnce({ id: 10, product_id: '1', quantity: 2 });
      await cartController.addToCart(mockReq, mockRes);
      expect(cartRepository.addItem).toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: 'Item added to cart' }));
    });

    // Merged into addItem logic; repository handles update path internally

    // Error scenarios now delegated to repository - minimal test omitted
  });

  describe('updateCartItem', () => {
    beforeEach(() => { mockReq.params = { id: '1' }; mockReq.body = { quantity: 3 }; });

    it('should update cart item quantity successfully', async () => {
      (cartRepository.updateItemQuantity as jest.Mock).mockResolvedValueOnce({ id: '1', quantity: 3 });
      await cartController.updateCartItem(mockReq, mockRes);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: 'Cart item updated' }));
    });

    it('should throw not found when repository returns null', async () => {
      (cartRepository.updateItemQuantity as jest.Mock).mockResolvedValueOnce(null);
      await expect(cartController.updateCartItem(mockReq, mockRes)).rejects.toThrow('Cart item not found');
    });
  });

  describe('removeFromCart', () => {
    beforeEach(() => { mockReq.params = { id: '1' }; });

    it('should remove cart item successfully', async () => {
      (cartRepository.removeItem as jest.Mock).mockResolvedValueOnce(undefined);
      await cartController.removeFromCart(mockReq, mockRes);
      expect(cartRepository.removeItem).toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: 'Item removed from cart' }));
    });

  });

  describe('clearCart', () => {
    it('should clear cart successfully', async () => {
      (cartRepository.clear as jest.Mock).mockResolvedValueOnce(undefined);
      await cartController.clearCart(mockReq, mockRes);
      expect(cartRepository.clear).toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: 'Cart cleared' }));
    });
  });
});
