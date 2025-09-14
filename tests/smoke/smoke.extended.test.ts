import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || '123456789012345678901234567890123456';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_API_KEY = process.env.SUPABASE_API_KEY || 'exampleapikey1234567890';
process.env.SKIP_DB_INIT = 'true';

// Mock supabase for auth user fetch
jest.mock('../../src/config/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: { id: 1, email: 'user@test.com', is_admin: false }, error: null }) }) })
    })
  }
}));

// State containers
let cart: any = { items: [] };
let wishlist: number[] = [];
let payments: any[] = [];

// Mock controllers
jest.mock('../../src/controllers/wishlist.controller', () => ({
  getWishlist: async (_req: any, res: any) => res.status(200).json({ success: true, data: wishlist }),
  addToWishlist: async (req: any, res: any) => { wishlist.push(Number(req.body.product_id)); return res.status(201).json({ success: true, data: wishlist }); },
  removeFromWishlist: async (req: any, res: any) => { wishlist = wishlist.filter(p => p !== Number(req.params.id)); return res.status(200).json({ success: true, data: wishlist }); },
  clearWishlist: async (_req: any, res: any) => { wishlist = []; return res.status(200).json({ success: true, data: wishlist }); }
}));

jest.mock('../../src/controllers/cart.controller', () => ({
  getCart: async (_req: any, res: any) => res.status(200).json({ success: true, data: cart }),
  addToCart: async (req: any, res: any) => { cart.items.push({ id: 10, product_id: Number(req.body.product_id), quantity: req.body.quantity || 1 }); return res.status(201).json({ success: true, data: cart }); },
  updateCartItem: async (req: any, res: any) => { cart.items = cart.items.map((i: any) => i.id === Number(req.params.id) ? { ...i, quantity: req.body.quantity } : i); return res.status(200).json({ success: true, data: cart }); },
  removeFromCart: async (req: any, res: any) => { cart.items = cart.items.filter((i: any) => i.id !== Number(req.params.id)); return res.status(200).json({ success: true, data: cart }); },
  clearCart: async (_req: any, res: any) => { cart.items = []; return res.status(200).json({ success: true, data: cart }); }
}));

jest.mock('../../src/controllers/payment/mercadopago.controller', () => ({
  createPaymentPreferenceFromOrder: async (req: any, res: any) => {
    const orderId = Number(req.body.order_id);
    const preference = { id: 'pref1', order_id: orderId, status: 'created' };
    if (!payments.find(p => p.order_id === orderId)) {
      payments.push({ id: 'pay1', order_id: orderId, status: 'pending', preference_id: 'pref1' });
    }
    return res.status(200).json({ success: true, data: preference });
  },
  getPaymentStatus: async (req: any, res: any) => {
    const orderId = Number(req.params.order_id);
    const p = payments.find(p => p.order_id === orderId);
    if (!p) return res.status(404).json({ success: false, error: { code: 'PAYMENT_NOT_FOUND', message: 'Not found' } });
    return res.status(200).json({ success: true, data: p });
  },
  getUserPayments: async (_req: any, res: any) => res.status(200).json({ success: true, data: payments }),
  refundPayment: async (req: any, res: any) => {
    const p = payments.find(p => p.id === req.params.payment_id);
    if (!p) return res.status(404).json({ success: false, error: { code: 'PAYMENT_NOT_FOUND', message: 'Not found' } });
    p.status = 'refunded';
    return res.status(200).json({ success: true, data: p });
  }
}));

jest.mock('../../src/controllers/payment/status.controller', () => ({
  checkAndUpdatePaymentStatus: async (req: any, res: any) => {
    const orderId = Number(req.params.order_id);
    let p = payments.find(p => p.order_id === orderId);
    if (!p) {
      // create a pending payment first (simulate background creation)
      p = { id: 'pay1', order_id: orderId, status: 'pending', preference_id: 'pref1' };
      payments.push(p);
    }
    p.status = 'approved';
    return res.status(200).json({ success: true, data: p });
  }
}));

// Reuse existing order controller mock from base smoke if needed or create lightweight one here
let order: any = null;
jest.mock('../../src/controllers/order.controller', () => ({
  getOrders: async (_req: any, res: any) => res.status(200).json({ success: true, data: order ? [order] : [] }),
  createOrder: async (req: any, res: any) => { order = { id: 2, status: 'pending', total: 100 }; return res.status(201).json({ success: true, data: order }); },
  getOrderById: async (_req: any, res: any) => order ? res.status(200).json({ success: true, data: order }) : res.status(404).json({ success: false, error: { code: 'ORDER_NOT_FOUND', message: 'Not found' } }),
  cancelOrder: async (_req: any, res: any) => { if (!order) return res.status(404).json({ success: false, error: { code: 'ORDER_NOT_FOUND', message: 'Not found' } }); order = { ...order, status: 'cancelled' }; return res.status(200).json({ success: true, data: order }); }
}));

import { app } from '../../src/app';

function authHeader(userId = 1) {
  const token = jwt.sign({ id: userId, email: 'user@test.com' }, process.env.JWT_SECRET!, { expiresIn: '1h' });
  return `Bearer ${token}`;
}

describe('Extended Smoke Flow', () => {
  it('Wishlist add & list', async () => {
    const add = await request(app)
      .post('/api/wishlist/items')
      .set('Authorization', authHeader())
  .send({ product_id: 1 });
    expect(add.status).toBe(201);
    const list = await request(app)
      .get('/api/wishlist')
      .set('Authorization', authHeader());
    expect(list.status).toBe(200);
  expect(list.body.data).toContain(1);
  });

  it('Cart add, update, remove', async () => {
    const add = await request(app)
      .post('/api/cart/items')
      .set('Authorization', authHeader())
  .send({ product_id: 1, quantity: 2 });
    expect(add.status).toBe(201);
    const update = await request(app)
  .put('/api/cart/items/10')
      .set('Authorization', authHeader())
      .send({ quantity: 5 });
    expect(update.status).toBe(200);
    const remove = await request(app)
  .delete('/api/cart/items/10')
      .set('Authorization', authHeader());
    expect(remove.status).toBe(200);
  });

  it('Order + Payment preference + status lifecycle', async () => {
    const createOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', authHeader())
      .send({ shipping_address_id: 1, payment_method: 'credit_card' });
    expect(createOrder.status).toBe(201);

    const pref = await request(app)
      .post('/api/payments/create-payment-intent')
      .set('Authorization', authHeader())
  .send({ order_id: 2 });
    expect(pref.status).toBe(200);

    const status1 = await request(app)
  .get('/api/payments/orders/2')
      .set('Authorization', authHeader());
    expect(status1.status).toBe(200);
    expect(status1.body.data.status).toBe('pending');

    const recheck = await request(app)
  .post('/api/payments/orders/2/check-status')
      .set('Authorization', authHeader());
    expect(recheck.status).toBe(200);
    expect(recheck.body.data.status).toBe('approved');

    const refund = await request(app)
      .post('/api/payments/pay1/refund')
      .set('Authorization', authHeader())
  .send({ reason: 'requested_by_customer' });
    expect(refund.status).toBe(200);
    expect(refund.body.data.status).toBe('refunded');
  });
});
