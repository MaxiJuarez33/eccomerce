import request from 'supertest';
import app from '../../src/app';
import { generateToken, generateRefreshToken } from '../../src/config/jwt';
import * as jwtModule from '../../src/config/jwt';
import { config } from '../../src/config/env';
import mockSupabase, { mockSupabase as supabaseMock } from '../mocks/supabase.mock';

// NOTE: This test assumes in-memory behavior; adjust if DB required.

describe('Auth refresh & logout flow', () => {
  const user = { id: 9999, email: 'test@example.com', is_admin: false, token_version: 1 } as any;
  let accessToken: string;
  let refreshToken: string;
  let currentVersion = 1;

  beforeAll(() => {
    // Monkey patch supabase or repositories if needed (skipped here for brevity)
  });

  test('login (simulate) issues tokens', () => {
  accessToken = generateToken({ id: user.id, email: user.email, isAdmin: false });
  refreshToken = generateRefreshToken(user.id, user.token_version, config.jwt.refreshSecret, config.jwt.refreshExpireDays);
    expect(accessToken).toBeDefined();
    expect(refreshToken).toBeDefined();
  });

  beforeEach(() => {
    // Persistent override for users table returning currentVersion
    (supabaseMock.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'users') {
        const builder: any = { ...require('../mocks/supabase.mock').mockSupabaseQueryBuilder };
        builder.then = jest.fn((resolve: any) => resolve({ data: { id: user.id, email: user.email, is_admin: false, token_version: currentVersion }, error: null }));
        builder.select = jest.fn().mockReturnValue(builder);
        builder.eq = jest.fn().mockReturnValue(builder);
        builder.single = jest.fn().mockReturnValue(builder);
        builder.update = jest.fn().mockReturnValue(builder);
        return builder;
      }
      const base = { ...require('../mocks/supabase.mock').mockSupabaseQueryBuilder };
      base.then = jest.fn((resolve: any) => resolve({ data: null, error: null }));
      return base;
    });
  });

  test('refresh provides new pair', async () => {
    jest.spyOn(jwtModule, 'verifyRefreshToken').mockReturnValue({ sub: user.id, ver: 1, type: 'refresh' });
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refresh_token: refreshToken })
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.refresh_token).toBeDefined();
    accessToken = res.body.data.token;
    refreshToken = res.body.data.refresh_token;
  });

  test('logout increments token_version (simulate) invalidates refresh', async () => {
    // Call logout endpoint (requires Authorization header)
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(res.body.success).toBe(true);
    // Simulate DB token_version increment
    currentVersion = 2;
  });

  test('old refresh now invalid (expect 401)', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refresh_token: refreshToken })
      .expect(401);
    expect(res.body.success).toBe(false);
  });
});
