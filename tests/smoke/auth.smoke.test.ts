import request from 'supertest';
import app from '../../src/app';

describe('Auth smoke', () => {
  test('Unprotected status is accessible', async () => {
    const res = await request(app).get('/status');
    expect(res.status).toBe(200);
  });
  test('Protected orders requires auth', async () => {
    const res = await request(app).get('/api/orders');
    expect([401,403]).toContain(res.status);
  });
});
