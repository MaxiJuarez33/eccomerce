// Mock for Supabase client
export const mockSupabaseQueryBuilder = {
  select: jest.fn().mockReturnThis(),
  from: jest.fn().mockReturnThis(),
  insert: jest.fn().mockReturnThis(),
  update: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  neq: jest.fn().mockReturnThis(),
  gt: jest.fn().mockReturnThis(),
  gte: jest.fn().mockReturnThis(),
  lt: jest.fn().mockReturnThis(),
  lte: jest.fn().mockReturnThis(),
  like: jest.fn().mockReturnThis(),
  ilike: jest.fn().mockReturnThis(),
  or: jest.fn().mockReturnThis(),
  and: jest.fn().mockReturnThis(),
  in: jest.fn().mockReturnThis(),
  is: jest.fn().mockReturnThis(),
  not: jest.fn().mockReturnThis(),
  single: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  offset: jest.fn().mockReturnThis(),
  range: jest.fn().mockReturnThis(),
  order: jest.fn().mockReturnThis(),
  maybeSingle: jest.fn().mockReturnThis(),
  then: jest.fn((resolve) => resolve({ data: null, error: null }))
};

// Create a factory function for mock responses
export const createMockSupabaseResponse = (data: any = null, error: any = null) => ({
  data,
  error
});

// Mock data generators
export const mockUserData = {
  id: '123',
  email: 'test@example.com',
  first_name: 'Test',
  last_name: 'User',
  is_admin: false,
  created_at: new Date().toISOString()
};

export const mockProductData = {
  id: '1',
  name: 'Test Product',
  slug: 'test-product',
  description: 'Test description',
  price: 99.99,
  stock_quantity: 10,
  sku: 'TEST-001',
  category_id: '1',
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

export const mockCartData = {
  id: '1',
  user_id: '123',
  session_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

export const mockCartItemData = {
  id: '1',
  cart_id: '1',
  product_id: '1',
  quantity: 2,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  products: mockProductData
};

export const mockAddressData = {
  id: '1',
  user_id: '123',
  name: 'Home',
  address_line1: '123 Main St',
  address_line2: 'Apt 1',
  city: 'Test City',
  state: 'Test State',
  postal_code: '12345',
  country: 'Test Country',
  phone: '+1234567890',
  special_instructions: 'Test instructions',
  is_default: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

export const mockOrderData = {
  id: '1',
  user_id: '123',
  status: 'pending',
  total_amount: 199.98,
  shipping_address_id: '1',
  billing_address_id: '1',
  payment_intent_id: 'pi_test_123',
  notes: 'Test order',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

// Main Supabase mock
const mockSupabase = {
  from: jest.fn((table: string) => {
    const builder = { ...mockSupabaseQueryBuilder };
    
    // Override methods based on table for more realistic responses
    switch (table) {
      case 'users':
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse(mockUserData)));
        break;
      case 'products':
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse([mockProductData])));
        break;
      case 'carts':
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse(mockCartData)));
        break;
      case 'cart_items':
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse([mockCartItemData])));
        break;
      case 'addresses':
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse([mockAddressData])));
        break;
      case 'orders':
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse([mockOrderData])));
        break;
      default:
        builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse(null)));
    }
    
    return builder;
  })
};

// Helper to set up custom mock responses
export const setupSupabaseMock = (table: string, method: string, response: any) => {
  mockSupabase.from.mockImplementation((tableName: string) => {
    if (tableName === table) {
      const builder = { ...mockSupabaseQueryBuilder };
      builder.then = jest.fn((resolve) => resolve(response));
      return builder;
    }
    return mockSupabaseQueryBuilder;
  });
};

// Helper to simulate errors
export const setupSupabaseError = (table: string, error: any) => {
  mockSupabase.from.mockImplementation((tableName: string) => {
    if (tableName === table) {
      const builder = { ...mockSupabaseQueryBuilder };
      builder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse(null, error)));
      return builder;
    }
    return mockSupabaseQueryBuilder;
  });
};

// Reset function for tests
export const resetSupabaseMocks = () => {
  jest.clearAllMocks();
  mockSupabase.from.mockImplementation(() => mockSupabaseQueryBuilder);
  Object.keys(mockSupabaseQueryBuilder).forEach(key => {
    if (typeof mockSupabaseQueryBuilder[key as keyof typeof mockSupabaseQueryBuilder] === 'function') {
      (mockSupabaseQueryBuilder[key as keyof typeof mockSupabaseQueryBuilder] as jest.Mock).mockReturnThis();
    }
  });
  mockSupabaseQueryBuilder.then = jest.fn((resolve) => resolve(createMockSupabaseResponse(null)));
};

// Export for global mocking
export { mockSupabase };
export default mockSupabase;
