// External service mocks
export const mockJWT = {
  sign: jest.fn(() => 'jwt-token'),
  verify: jest.fn(() => ({ userId: '123', id: '123', email: 'test@example.com' })),
  decode: jest.fn(() => ({ userId: '123', id: '123', email: 'test@example.com' }))
};

export const mockBcrypt = {
  hash: jest.fn(() => Promise.resolve('hashed-password')),
  compare: jest.fn(() => Promise.resolve(true)),
  genSalt: jest.fn(() => Promise.resolve('salt'))
};

// MercadoPago types and mocks
export interface PreferenceResponseType {
  id: string;
  init_point: string;
  sandbox_init_point: string;
}

export interface PaymentResponseType {
  id: number;
  status: string;
  status_detail: string;
  payment_method_id: string;
  payment_type_id: string;
  transaction_amount: number;
  date_created: string;
  date_approved?: string;
}

export const mockMercadoPago = {
  MercadoPagoConfig: jest.fn().mockImplementation(() => ({
    configure: jest.fn(),
    preferences: {
      create: jest.fn(() => Promise.resolve({
        body: {
          id: 'mp_preference_123',
          init_point: 'https://www.mercadopago.com/checkout/v1/redirect',
          sandbox_init_point: 'https://sandbox.mercadopago.com/checkout/v1/redirect'
        } as PreferenceResponseType
      }))
    },
    payment: {
      findById: jest.fn(() => Promise.resolve({
        body: {
          id: 123,
          status: 'approved',
          status_detail: 'accredited',
          payment_method_id: 'visa',
          payment_type_id: 'credit_card',
          transaction_amount: 199.98,
          date_created: new Date().toISOString(),
          date_approved: new Date().toISOString()
        } as PaymentResponseType
      })),
      create: jest.fn(() => Promise.resolve({
        body: {
          id: 123,
          status: 'pending',
          status_detail: 'pending_waiting_payment',
          payment_method_id: 'visa',
          payment_type_id: 'credit_card',
          transaction_amount: 199.98,
          date_created: new Date().toISOString()
        } as PaymentResponseType
      })),
      get: jest.fn(() => Promise.resolve({
        body: {
          id: 123,
          status: 'approved',
          status_detail: 'accredited',
          payment_method_id: 'visa',
          payment_type_id: 'credit_card',
          transaction_amount: 199.98,
          date_created: new Date().toISOString(),
          date_approved: new Date().toISOString()
        } as PaymentResponseType
      }))
    },
    paymentMethods: {
      listAll: jest.fn(() => Promise.resolve({
        body: [
          { id: 'visa', name: 'Visa' },
          { id: 'mastercard', name: 'Mastercard' }
        ]
      }))
    }
  })),
  configure: jest.fn(),
  preferences: {
    create: jest.fn(() => Promise.resolve({
      body: {
        id: 'mp_preference_123',
        init_point: 'https://www.mercadopago.com/checkout/v1/redirect',
        sandbox_init_point: 'https://sandbox.mercadopago.com/checkout/v1/redirect'
      } as PreferenceResponseType
    }))
  },
  payment: {
    findById: jest.fn(() => Promise.resolve({
      body: {
        id: 123,
        status: 'approved',
        status_detail: 'accredited',
        payment_method_id: 'visa',
        payment_type_id: 'credit_card',
        transaction_amount: 199.98,
        date_created: new Date().toISOString(),
        date_approved: new Date().toISOString()
      } as PaymentResponseType
    })),
    create: jest.fn(() => Promise.resolve({
      body: {
        id: 123,
        status: 'pending',
        status_detail: 'pending_waiting_payment',
        payment_method_id: 'visa',
        payment_type_id: 'credit_card',
        transaction_amount: 199.98,
        date_created: new Date().toISOString()
      } as PaymentResponseType
    })),
    get: jest.fn(() => Promise.resolve({
      body: {
        id: 123,
        status: 'approved',
        status_detail: 'accredited',
        payment_method_id: 'visa',
        payment_type_id: 'credit_card',
        transaction_amount: 199.98,
        date_created: new Date().toISOString(),
        date_approved: new Date().toISOString()
      } as PaymentResponseType
    }))
  },
  paymentMethods: {
    listAll: jest.fn(() => Promise.resolve({
      body: [
        { id: 'visa', name: 'Visa' },
        { id: 'mastercard', name: 'Mastercard' }
      ]
    }))
  }
};

// Helper function to create payment preference mock
export const createPaymentPreferenceMock = (data?: Partial<PreferenceResponseType>) => ({
  id: 'mp_preference_123',
  init_point: 'https://www.mercadopago.com/checkout/v1/redirect',
  sandbox_init_point: 'https://sandbox.mercadopago.com/checkout/v1/redirect',
  ...data
});

// Helper function to create payment mock
export const createPaymentMock = (data?: Partial<PaymentResponseType>) => ({
  id: 123,
  status: 'approved',
  status_detail: 'accredited',
  payment_method_id: 'visa',
  payment_type_id: 'credit_card',
  transaction_amount: 199.98,
  date_created: new Date().toISOString(),
  date_approved: new Date().toISOString(),
  ...data
});

// Reset function for tests
export const resetExternalMocks = () => {
  jest.clearAllMocks();
};
