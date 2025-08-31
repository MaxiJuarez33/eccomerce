import { Request, Response } from 'express';
import { 
  createPaymentPreferenceFromOrder, 
  getPaymentStatus, 
  getUserPayments, 
  refundPayment 
} from '../../src/controllers/payment/mercadopago.controller';
import { handleMercadoPagoWebhook } from '../../src/controllers/payment/webhook.controller';
import { supabase } from '../../src/config/supabase';
import { createPaymentPreference, getPaymentById } from '../../src/config/mercadopago';
import { AuthenticatedRequest } from '../../src/middleware/auth.middleware';
import { PaymentStatus, OrderStatus } from '../../src/types';
import { mockRequest, mockResponse, mockAuthenticatedRequest, testUser } from '../mocks/express.mock';
import '../jest.setup';

// Mock dependencies
jest.mock('../../src/config/supabase');
jest.mock('../../src/config/mercadopago');
jest.mock('fs');
jest.mock('path');

const mockedSupabase = supabase as jest.Mocked<typeof supabase>;
const mockedCreatePaymentPreference = createPaymentPreference as jest.MockedFunction<typeof createPaymentPreference>;
const mockedGetPaymentById = getPaymentById as jest.MockedFunction<typeof getPaymentById>;

describe('Payment Controllers', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let authReq: Partial<AuthenticatedRequest>;

  const testOrder = {
    id: '1',
    user_id: testUser.id,
    total_amount: '99.99',
    status: 'pending',
    order_items: [
      {
        id: '1',
        product_id: '1',
        quantity: 2,
        unit_price: '49.99',
        products: {
          id: '1',
          name: 'Test Product',
          description: 'Test Description',
          price: '49.99',
          product_images: [
            { image_url: 'https://example.com/image.jpg', is_primary: true }
          ]
        }
      }
    ]
  };

  const testPayment = {
    id: '1',
    order_id: '1',
    amount: '99.99',
    status: PaymentStatus.PENDING,
    payment_method: 'mercadopago',
    payment_gateway: 'mercadopago',
    provider: 'mercadopago',
    external_id: 'pref_123456',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
    payment_data: null
  };

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    authReq = mockAuthenticatedRequest();
    jest.clearAllMocks();
  });

  describe('createPaymentPreferenceFromOrder', () => {
    beforeEach(() => {
      req.body = { order_id: '1' };
    });

    it('should create payment preference successfully', async () => {
      // Mock order fetch
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testOrder,
              error: null
            })
          })
        })
      } as any);      // Mock MercadoPago preference creation
      const mockPreference = {
        id: 'pref_123456',
        init_point: 'https://www.mercadopago.com/mla/checkout/start?pref_id=pref_123456',
        sandbox_init_point: 'https://sandbox.mercadopago.com/mla/checkout/start?pref_id=pref_123456'
      };
      mockedCreatePaymentPreference.mockResolvedValue(mockPreference);

      // Mock payment creation
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testOrder,
              error: null
            })
          })
        })
      } as any).mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testPayment,
              error: null
            })
          })
        })
      } as any);

      // Mock order update (optional)
      mockedSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null
          })
        })
      } as any);

      await createPaymentPreferenceFromOrder({...authReq, body: req.body} as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Payment preference created successfully',
        data: {
          preference_id: mockPreference.id,
          init_point: mockPreference.init_point,
          payment_id: testPayment.id,
          amount: 99.99
        }
      });
    });

    it('should throw error if user not authenticated', async () => {
      const unauthReq = { ...authReq, user: undefined } as AuthenticatedRequest;

      await expect(createPaymentPreferenceFromOrder(unauthReq, res as Response))
        .rejects.toThrow('User not authenticated');
    });

    it('should throw error if order not found', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(createPaymentPreferenceFromOrder({...authReq, body: req.body} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Order not found');
    });

    it('should throw error if user does not own the order', async () => {
      const otherUserOrder = { ...testOrder, user_id: 'other-user-id' };
      
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: otherUserOrder,
              error: null
            })
          })
        })
      } as any);

      await expect(createPaymentPreferenceFromOrder({...authReq, body: req.body} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('You do not have permission to access this order');
    });

    it('should throw error if order is not in pending state', async () => {
      const completedOrder = { ...testOrder, status: 'completed' };
      
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: completedOrder,
              error: null
            })
          })
        })
      } as any);

      await expect(createPaymentPreferenceFromOrder({...authReq, body: req.body} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Order is not in pending state');
    });

    it('should handle order items with price_at_time field', async () => {
      const orderWithPriceAtTime = {
        ...testOrder,
        order_items: [
          {
            ...testOrder.order_items[0],
            unit_price: null,
            price_at_time: '49.99'
          }
        ]
      };

      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: orderWithPriceAtTime,
              error: null
            })
          })
        })
      } as any);      const mockPreference = {
        id: 'pref_123456',
        init_point: 'https://www.mercadopago.com/mla/checkout/start?pref_id=pref_123456',
        sandbox_init_point: 'https://sandbox.mercadopago.com/mla/checkout/start?pref_id=pref_123456'
      };
      mockedCreatePaymentPreference.mockResolvedValue(mockPreference);

      // Mock payment creation
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: orderWithPriceAtTime,
              error: null
            })
          })
        })
      } as any).mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testPayment,
              error: null
            })
          })
        })
      } as any);

      await createPaymentPreferenceFromOrder({...authReq, body: req.body} as AuthenticatedRequest, res as Response);

      expect(mockedCreatePaymentPreference).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            unit_price: 49.99
          })
        ]),
        expect.any(Object)
      );
    });

    it('should handle missing product price', async () => {
      const orderWithoutPrice = {
        ...testOrder,
        order_items: [
          {
            ...testOrder.order_items[0],
            unit_price: null,
            price_at_time: null,
            products: {
              ...testOrder.order_items[0].products,
              price: null
            }
          }
        ]
      };

      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: orderWithoutPrice,
              error: null
            })
          })
        })
      } as any);

      await expect(createPaymentPreferenceFromOrder({...authReq, body: req.body} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('No valid price found for product 1');
    });
  });

  describe('getPaymentStatus', () => {
    beforeEach(() => {
      req.params = { order_id: '1' };
    });

    it('should get payment status successfully', async () => {
      // Mock order check
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: '1', user_id: testUser.id },
              error: null
            })
          })
        })
      } as any);

      // Mock payment fetch
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: testPayment,
                  error: null
                })
              })
            })
          })
        })
      } as any);

      await getPaymentStatus({...authReq, params: req.params} as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          order_id: 1,
          payment: expect.objectContaining({
            id: testPayment.id,
            amount: 99.99,
            status: testPayment.status
          })
        }
      });
    });

    it('should throw error if order not found', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(getPaymentStatus({...authReq, params: req.params} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Order not found');
    });

    it('should return null payment if no payment exists', async () => {
      // Mock order check
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: '1', user_id: testUser.id },
              error: null
            })
          })
        })
      } as any);

      // Mock no payment found
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: null,
                  error: null
                })
              })
            })
          })
        })
      } as any);

      await getPaymentStatus({...authReq, params: req.params} as AuthenticatedRequest, res as Response);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          order_id: 1,
          payment: null
        }
      });
    });
  });

  describe('getUserPayments', () => {
    it('should get user payments successfully', async () => {
      const userPayments = [
        {
          ...testPayment,
          orders: { status: 'pending', user_id: testUser.id }
        }
      ];

      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: userPayments,
              error: null
            })
          })
        })
      } as any);

      await getUserPayments(authReq as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          payments: [
            expect.objectContaining({
              id: testPayment.id,
              order_id: testPayment.order_id,
              amount: 99.99,
              status: testPayment.status,
              order_status: 'pending'
            })
          ]
        }
      });
    });

    it('should throw error if user not authenticated', async () => {
      const unauthReq = { ...authReq, user: undefined } as AuthenticatedRequest;

      await expect(getUserPayments(unauthReq, res as Response))
        .rejects.toThrow('User not authenticated');
    });

    it('should handle database error', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' }
            })
          })
        })
      } as any);

      await expect(getUserPayments(authReq as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Error fetching payments: Database error');
    });
  });

  describe('refundPayment', () => {
    beforeEach(() => {
      req.params = { payment_id: '1' };
    });

    it('should refund payment successfully', async () => {
      const refundablePayment = {
        ...testPayment,
        status: PaymentStatus.COMPLETED,
        orders: [{ user_id: testUser.id }]
      };

      // Mock payment fetch
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: refundablePayment,
              error: null
            })
          })
        })
      } as any);

      // Mock payment status update
      mockedSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null
          })
        })
      } as any);

      // Mock order status update
      mockedSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null
          })
        })
      } as any);

      await refundPayment({...authReq, params: req.params} as AuthenticatedRequest, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Payment refunded successfully',
        data: { payment_id: 1 }
      });
    });

    it('should throw error if payment not found', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(refundPayment({...authReq, params: req.params} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Payment not found');
    });

    it('should throw error if payment cannot be refunded', async () => {
      const nonRefundablePayment = {
        ...testPayment,
        status: PaymentStatus.PENDING,
        orders: [{ user_id: testUser.id }]
      };

      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: nonRefundablePayment,
              error: null
            })
          })
        })
      } as any);

      await expect(refundPayment({...authReq, params: req.params} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Payment cannot be refunded');
    });

    it('should throw error for unsupported payment provider', async () => {
      const unsupportedPayment = {
        ...testPayment,
        status: PaymentStatus.COMPLETED,
        provider: 'stripe',
        orders: [{ user_id: testUser.id }]
      };

      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: unsupportedPayment,
              error: null
            })
          })
        })
      } as any);

      await expect(refundPayment({...authReq, params: req.params} as AuthenticatedRequest, res as Response))
        .rejects.toThrow('Unsupported payment provider');
    });
  });

  describe('handleMercadoPagoWebhook', () => {
    it('should handle payment webhook successfully', async () => {      req.body = {
        type: 'payment',
        data: { id: 123 }
      };// Mock payment details from MercadoPago
      mockedGetPaymentById.mockResolvedValue({
        id: 123,
        status: 'approved',
        status_detail: 'accredited',
        payment_method_id: 'visa',
        payment_type_id: 'credit_card',
        transaction_amount: 199.98,
        date_created: new Date().toISOString(),
        date_approved: new Date().toISOString(),
        external_reference: 'order_1'
      });

      await handleMercadoPagoWebhook(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Webhook received, processing in background',
        received_at: expect.any(String)
      });
    });

    it('should handle webhook with alternative format', async () => {
      req.body = {
        action: 'payment.updated',
        data: { id: 'mp_payment_123' }
      };

      await handleMercadoPagoWebhook(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Webhook received, processing in background',
        received_at: expect.any(String)
      });
    });

    it('should handle webhook with resource format', async () => {
      req.body = {
        resource: 'https://api.mercadopago.com/v1/payments/mp_payment_123',
        topic: 'payment'
      };

      await handleMercadoPagoWebhook(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Webhook received, processing in background',
        received_at: expect.any(String)
      });
    });

    it('should handle unrecognized webhook format', async () => {
      req.body = {
        unknown_field: 'unknown_value'
      };

      await handleMercadoPagoWebhook(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Webhook received, processing in background',
        received_at: expect.any(String)
      });
    });
  });
});
