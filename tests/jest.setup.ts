/* eslint-disable no-console */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { mockJWT, mockBcrypt } from './mocks/external.mock';
import mockSupabase from './mocks/supabase.mock';

// Cargar variables de entorno para tests
dotenv.config({ path: '.env.test' });

// Configurar timeout global para tests
jest.setTimeout(30000);

// Global mocks setup - must be before any imports
jest.mock('jsonwebtoken', () => mockJWT);
jest.mock('bcryptjs', () => mockBcrypt);

// Mock MercadoPago with constructor
jest.mock('mercadopago', () => {
  const mockConfig = jest.fn().mockImplementation(() => ({}));
  const mockPreference = jest.fn().mockImplementation(() => ({
    create: jest.fn(() => Promise.resolve({
      id: 'mp_preference_123',
      init_point: 'https://www.mercadopago.com/checkout/v1/redirect',
      sandbox_init_point: 'https://sandbox.mercadopago.com/checkout/v1/redirect'
    }))
  }));
  const mockPayment = jest.fn().mockImplementation(() => ({
    get: jest.fn(() => Promise.resolve({
      id: 123,
      status: 'approved',
      status_detail: 'accredited',
      payment_method_id: 'visa',
      payment_type_id: 'credit_card',
      transaction_amount: 199.98,
      date_created: new Date().toISOString(),
      date_approved: new Date().toISOString()
    }))
  }));
  const mockMerchantOrder = jest.fn().mockImplementation(() => ({
    get: jest.fn(() => Promise.resolve({
      id: 123,
      status: 'approved',
      external_reference: 'order_123'
    }))
  }));

  return {
    MercadoPagoConfig: mockConfig,
    Preference: mockPreference,
    Payment: mockPayment,
    MerchantOrder: mockMerchantOrder
  };
});

// Mock Supabase
jest.mock('../src/config/supabase', () => ({
  supabase: mockSupabase,
  default: mockSupabase
}));

// Mock fetch globally for any remaining fetch calls
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
    status: 200,
    statusText: 'OK'
  } as Response)
);

// Mock console logs en tests para limpiar output
const originalError = console.error;
const originalLog = console.log;
const originalWarn = console.warn;

beforeAll(() => {
  console.error = jest.fn();
  console.log = jest.fn();
  console.warn = jest.fn();
});

afterAll(() => {
  console.error = originalError;
  console.log = originalLog;
  console.warn = originalWarn;
});

// Setup de variables de entorno por defecto
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only-32-chars-min';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000';
process.env.SECURITY_TXT_CONTACT = 'mailto:security@example.com';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_API_KEY = 'test-key-1234567890';
process.env.MERCADOPAGO_ACCESS_TOKEN = 'test-mp-token';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-1234567890';
process.env.REFRESH_TOKEN_EXPIRE_DAYS = '7';
process.env.ENABLE_HSTS = 'false';
