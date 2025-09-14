import request from 'supertest';
import jwt from 'jsonwebtoken';

// Import the app after setting env to avoid early failures
process.env.JWT_SECRET = process.env.JWT_SECRET || '123456789012345678901234567890123456';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_API_KEY = process.env.SUPABASE_API_KEY || 'exampleapikey1234567890';
process.env.SKIP_DB_INIT = 'true';

// Mocks --------------------------------------------------
// Mock supabase in auth middleware path
jest.mock('../../src/config/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: { id: 1, email: 'user@test.com', is_admin: false }, error: null }) }) })
    })
  }
}));

// Mock product controller
jest.mock('../../src/controllers/product-supabase.controller', () => ({
  getProducts: async (_req: any, res: any) => {
    return res.status(200).json({ success: true, data: [{ id: 'p1', name: 'Product 1' }], meta: { page: 1, pageSize: 1, total: 1, totalPages: 1 } });
  },
  getProductById: async (_req: any, res: any) => {
    return res.status(200).json({ success: true, data: { id: 'p1', name: 'Product 1' } });
  },
  createProduct: async (_req: any, res: any) => res.status(201).json({ success: true, data: { id: 'p1' } }),
  updateProduct: async (_req: any, res: any) => res.status(200).json({ success: true, data: { id: 'p1' } }),
  deleteProduct: async (_req: any, res: any) => res.status(204).send()
}));

// Mock order controller
let currentOrder: any = null;
jest.mock('../../src/controllers/order.controller', () => ({
  getOrders: async (_req: any, res: any) => {
    return res.status(200).json({ success: true, data: currentOrder ? [currentOrder] : [] });
  },
  createOrder: async (req: any, res: any) => {
    currentOrder = { id: 'o1', status: 'pending', items: [], address_id: req.body?.address_id || 'addr1' };
    return res.status(201).json({ success: true, data: currentOrder });
  },
  getOrderById: async (_req: any, res: any) => {
    if (!currentOrder) return res.status(404).json({ success: false, error: { code: 'ORDER_NOT_FOUND', message: 'Not found' } });
    return res.status(200).json({ success: true, data: currentOrder });
  },
  cancelOrder: async (_req: any, res: any) => {
    if (!currentOrder) return res.status(404).json({ success: false, error: { code: 'ORDER_NOT_FOUND', message: 'Not found' } });
    currentOrder = { ...currentOrder, status: 'cancelled' };
    return res.status(200).json({ success: true, data: currentOrder });
  }
}));

import { app } from '../../src/app';

// Helper to create auth header
function authHeader(userId = 1) {
  const token = jwt.sign({ id: userId, email: 'user@test.com' }, process.env.JWT_SECRET!, { expiresIn: '1h' });
  return `Bearer ${token}`;
}

describe('Smoke Flow', () => {
  it('GET /health returns OK', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });

  it('Lists products', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('Creates order (auth)', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', authHeader())
      .send({ shipping_address_id: 1, payment_method: 'credit_card' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('pending');
  });

  it('Cancels order (auth)', async () => {
    const res = await request(app)
      .put('/api/orders/1/cancel')
      .set('Authorization', authHeader());
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
  });
});
