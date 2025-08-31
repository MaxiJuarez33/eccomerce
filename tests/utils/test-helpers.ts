export const createTestProduct = (overrides = {}) => ({
  id: 1,
  name: 'Test Product',
  description: 'A test product',
  price: 99.99,
  stock_quantity: 10,
  sku: 'TEST-001',
  category_id: 1,
  is_active: true,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestUser = (overrides = {}) => ({
  id: 1,
  email: 'test@example.com',
  first_name: 'Test',
  last_name: 'User',
  password_hash: 'hashed_password',
  is_admin: false,
  phone: null,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestAddress = (overrides = {}) => ({
  id: 1,
  user_id: 1,
  name: 'Home',
  address_line1: '123 Test St',
  address_line2: null,
  city: 'Test City',
  state: 'TS',
  postal_code: '12345',
  country: 'US',
  phone: '555-1234',
  special_instructions: null,
  is_default: true,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestCart = (overrides = {}) => ({
  id: 1,
  user_id: 1,
  session_id: null,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestCartItem = (overrides = {}) => ({
  id: 1,
  cart_id: 1,
  product_id: 1,
  quantity: 2,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestOrder = (overrides = {}) => ({
  id: 1,
  user_id: 1,
  status: 'pending',
  total_amount: 199.98,
  shipping_address_id: 1,
  billing_address_id: 1,
  payment_intent_id: null,
  notes: 'Test order',
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestOrderItem = (overrides = {}) => ({
  id: 1,
  order_id: 1,
  product_id: 1,
  quantity: 2,
  price_at_time: 99.99,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

export const createTestPayment = (overrides = {}) => ({
  id: 1,
  order_id: 1,
  payment_method: 'mercadopago',
  payment_status: 'pending',
  amount: 199.98,
  currency: 'ARS',
  external_payment_id: 'MP123456',
  external_payment_status: 'pending',
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

// Helper para crear datos de respuesta de API
export const createApiResponse = (data: any, success = true, message = '') => ({
  success,
  message,
  data,
});

// Helper para crear errores de validación
export const createValidationError = (field: string, errors: string[]) => ({
  field,
  errors,
});

// Helper para simular delay en tests
export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper para generar IDs únicos en tests
let testIdCounter = 1000;
export const getNextTestId = () => ++testIdCounter;
