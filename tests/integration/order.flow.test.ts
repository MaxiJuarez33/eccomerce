import request from 'supertest';
import app from '../../src/app';

describe('Order creation flow (integration minimal)', () => {
  // This test is a placeholder; real DB should be mocked or a test schema used
  test('GET /status returns ok', async () => {
    const res = await request(app).get('/status');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });
});
