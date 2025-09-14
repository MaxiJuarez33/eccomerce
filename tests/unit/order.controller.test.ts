import * as orderController from '../../src/controllers/order.controller';
import { createMockRequest, createMockResponse, mockUser } from '../mocks/express.mock';
import { orderRepository } from '../../src/repositories';

jest.mock('../../src/repositories', () => ({
  __esModule: true,
  orderRepository: {
    listByUser: jest.fn(),
    findAdaptiveById: jest.fn(),
    createOrderWithItems: jest.fn(),
    cancelOrder: jest.fn(),
    buildThankYouEmailPayload: jest.fn()
  }
}));

jest.mock('../../src/services/order-notification.service', () => ({
  orderNotificationService: { sendThankYou: jest.fn() }
}));

jest.mock('../../src/config', () => ({
  __esModule: true,
  supabase: {
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    single: jest.fn(),
    delete: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    range: jest.fn().mockReturnThis()
  },
  log: { success: jest.fn(), warn: jest.fn(), debug: jest.fn(), error: jest.fn() }
}));

describe('Order Controller', () => {
  let mockReq: any;
  let mockRes: any;

  const supabaseMock: any = require('../../src/config').supabase;

  beforeEach(() => {
    mockReq = createMockRequest({}, {}, {}, mockUser);
    mockRes = createMockResponse();
    jest.clearAllMocks();
  });

  describe('getOrders', () => {
    it('should return user orders successfully', async () => {
      (orderRepository.listByUser as jest.Mock).mockResolvedValueOnce({ data: [{ id: 1, status: 'pending', total_amount: 99.99 }], total: 1, page: 1, limit: 10 });
      await orderController.getOrders(mockReq, mockRes);
      expect(orderRepository.listByUser).toHaveBeenCalledWith(String(mockUser.id), { page: 1, limit: 10, status: undefined });
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, data: expect.arrayContaining([expect.objectContaining({ id: 1 })]) }));
    });

    it('should return empty array when no orders exist', async () => {
      (orderRepository.listByUser as jest.Mock).mockResolvedValueOnce({ data: [], total: 0, page: 1, limit: 10 });
      await orderController.getOrders(mockReq, mockRes);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, data: [] }));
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
      const order = { id: 1, user_id: mockUser.id, status: 'pending', total_amount: 1200, order_items: [{ id: 1, quantity: 2 }], shipping_address: { address_line1: 'X' } };
      (orderRepository.findAdaptiveById as jest.Mock).mockResolvedValueOnce({ order, schema: 'Query 1' });
      await orderController.getOrderById(mockReq, mockRes);
      expect(orderRepository.findAdaptiveById).toHaveBeenCalledWith(String(mockUser.id), '1');
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, data: expect.objectContaining({ id: 1 }) }));
    });

    it('should throw error for order not found', async () => {
      (orderRepository.findAdaptiveById as jest.Mock).mockResolvedValueOnce({ order: null, schema: null });
      await expect(orderController.getOrderById(mockReq, mockRes)).rejects.toThrow('Order not found');
    });

    it('should throw error when repo fails to fetch', async () => {
      (orderRepository.findAdaptiveById as jest.Mock).mockRejectedValueOnce(new Error('db error'));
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
      const cartItems = [{ product_id: 1, quantity: 2, products: { id: 1, name: 'P', price: 100, stock_quantity: 10 } }];
      const userCart = [{ id: 77 }];
      const chain = () => api;
      const api: any = {
        select: jest.fn().mockImplementation(chain),
        eq: jest.fn().mockImplementation(chain),
        order: jest.fn().mockImplementation(chain),
        limit: jest.fn().mockImplementation(chain),
        single: jest.fn()
      };
      // First from('cart_items') call returns cart items
      const fromMock = jest.fn()
        .mockReturnValueOnce(api) // fetch cart items
        .mockReturnValueOnce(api) // fetch cart (clear operation)
        .mockReturnValueOnce(api) // delete cart items
        .mockReturnValue(api);
      api.single
        .mockResolvedValueOnce({ data: cartItems, error: null }) // cart items select single? (not actually used because select().eq() returns array path) safeguard
        .mockResolvedValue({ data: null, error: null });
      // Simulate select().eq() returning cart items array
      api.select.mockReturnValue(api);
      api.eq.mockReturnValue(api);
      // When controller later fetches user cart: we return userCart through order/limit chain culminating in limit() and maybe single()
      api.order.mockReturnValue(api);
      api.limit.mockReturnValue({ data: userCart, error: null });
      // Mock supabase global
      (require('../../src/config').supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'cart_items') {
          return {
            select: () => ({ eq: () => ({ data: cartItems, error: null }) }),
            delete: () => ({ eq: () => ({ data: { deleted: true }, error: null }) })
          } as any;
        }
        if (table === 'carts') {
          return {
            select: () => ({ eq: () => ({ order: () => ({ limit: () => ({ data: userCart, error: null }) }) }) })
          } as any;
        }
        if (table === 'orders') {
          return { insert: () => ({ select: () => ({ single: () => ({ data: { id: 9, status: 'pending' }, error: null }) }) }) } as any;
        }
        if (table === 'cart_items_delete') {
          return { delete: () => ({ eq: () => ({}) }) } as any;
        }
        return api;
      });
      (orderRepository.createOrderWithItems as jest.Mock).mockResolvedValueOnce({ order: { id: 9, status: 'pending' }, orderNumber: 'ORD-1', subtotal: 200, totalAmount: 200, finalShippingAmount: 0, currentShippingThreshold: 50000, currentShippingCost: 13000 });
      (orderRepository.buildThankYouEmailPayload as jest.Mock).mockReturnValue({});
      await orderController.createOrder(mockReq, mockRes);
      expect(orderRepository.createOrderWithItems).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: 'Order created successfully' }));
    });

    it('should throw error for empty cart', async () => {
      (require('../../src/config').supabase.from as jest.Mock).mockReturnValue({
        select: () => ({ eq: () => ({ data: [], error: null }) }),
        eq: () => ({ select: () => ({ eq: () => ({ data: [], error: null }) }) })
      });
      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow('Cart is empty');
    });

    it('should propagate repository failure', async () => {
      const cartItems = [{ product_id: 1, quantity: 1, products: { id: 1, name: 'P', price: 100 } }];
      (require('../../src/config').supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'cart_items') {
          return { select: () => ({ eq: () => ({ data: cartItems, error: null }) }) } as any;
        }
        if (table === 'orders') {
          return { insert: () => ({ select: () => ({ single: () => ({ data: { id: 10 }, error: null }) }) }) } as any;
        }
        if (table === 'carts') {
          return { select: () => ({ eq: () => ({ order: () => ({ limit: () => ({ data: [{ id: 1 }], error: null }) }) }) }) } as any;
        }
        return {} as any;
      });
      (orderRepository.createOrderWithItems as jest.Mock).mockRejectedValueOnce(new Error('create fail'));
      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow('create fail');
    });

    it('should throw if unauthenticated on create', async () => {
      mockReq.user = null;
      await expect(orderController.createOrder(mockReq, mockRes)).rejects.toThrow('User not authenticated');
    });
  });

  describe('cancelOrder', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
    });

    it('should cancel order successfully', async () => {
      (orderRepository.cancelOrder as jest.Mock).mockResolvedValueOnce({ order: { id: 1, status: 'cancelled' }, reason: null });
      await orderController.cancelOrder(mockReq, mockRes);
      expect(orderRepository.cancelOrder).toHaveBeenCalledWith(String(mockUser.id), '1');
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: 'Order cancelled successfully' }));
    });

    it('should throw error for order not found', async () => {
      (orderRepository.cancelOrder as jest.Mock).mockResolvedValueOnce({ order: null, reason: 'NOT_FOUND' });
      await expect(orderController.cancelOrder(mockReq, mockRes)).rejects.toThrow('Order not found');
    });

    it('should throw error for immutable status', async () => {
      (orderRepository.cancelOrder as jest.Mock).mockResolvedValueOnce({ order: null, reason: 'IMMUTABLE_STATUS' });
      await expect(orderController.cancelOrder(mockReq, mockRes)).rejects.toThrow('Order cannot be cancelled in its current status');
    });
    
    it('throws if unauthenticated on cancel', async () => {
      mockReq.user = null;
      await expect(orderController.cancelOrder(mockReq, mockRes)).rejects.toThrow('User not authenticated');
    });
  });
});
