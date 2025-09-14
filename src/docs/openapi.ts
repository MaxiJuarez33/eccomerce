// eslint-disable-next-line @typescript-eslint/no-var-requires
const swaggerJSDoc: any = require('swagger-jsdoc');
// Rebuilt components (securitySchemes, schemas, responses) with corrected structure
const components = {
  securitySchemes: {
    bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
  },
  schemas: {
    StandardError: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            message: { type: 'string' },
            details: { type: 'object', additionalProperties: true }
          },
          required: ['code','message']
        }
      },
      required: ['success','error'],
      example: { success: false, error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Invalid credentials' } }
    },
    ErrorCodesReference: {
      type: 'array',
      description: 'Subset of standardized error codes. Full list in docs/ERROR_CODES.md',
      items: { type: 'string', example: 'AUTH_REQUIRED' }
    },
    AuthUser: {
      type: 'object',
      properties: {
        id: { type: 'string' }, email: { type: 'string', format: 'email' }, first_name: { type: 'string' }, last_name: { type: 'string' }, is_admin: { type: 'boolean' }, created_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','email','is_admin']
    },
    AuthLoginResponse: {
      type: 'object',
      properties: { success: { type: 'boolean', example: true }, data: { type: 'object', properties: { user: { $ref: '#/components/schemas/AuthUser' }, token: { type: 'string' } }, required: ['user','token'] }, message: { type: 'string' } },
      required: ['success','data'],
      example: { success: true, data: { user: { id: 'user_01', email: 'demo@example.com', first_name: 'Demo', last_name: 'User', is_admin: false, created_at: '2025-09-12T10:00:00.000Z' }, token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' }, message: 'Login successful' }
    },
    AuthRefreshRequest: { type: 'object', properties: { refresh_token: { type: 'string' } }, required: ['refresh_token'], example: { refresh_token: 'eyJ...refresh' } },
    AuthRefreshResponse: { type: 'object', properties: { success: { type: 'boolean', example: true }, data: { type: 'object', properties: { token: { type: 'string' }, refresh_token: { type: 'string' } }, required: ['token','refresh_token'] }, message: { type: 'string', example: 'Token refreshed' } }, required: ['success','data'], example: { success: true, data: { token: 'newAccessJwt', refresh_token: 'newRefreshJwt' }, message: 'Token refreshed' } },
    AuthLogoutResponse: { type: 'object', properties: { success: { type: 'boolean', example: true }, data: { type: 'object', properties: { token_version: { type: 'integer', example: 2 } }, required: ['token_version'] }, message: { type: 'string', example: 'Logged out' } }, required: ['success','data'], example: { success: true, data: { token_version: 2 }, message: 'Logged out' } },
    WishlistItem: { type: 'object', properties: { id: { type: 'integer' }, product_id: { type: 'string' }, created_at: { type: 'string', format: 'date-time' } }, required: ['id','product_id'] },
    WishlistResponse: { type: 'object', properties: { success: { type: 'boolean', example: true }, data: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/WishlistItem' } }, total_items: { type: 'integer' } }, required: ['items','total_items'] }, message: { type: 'string' } }, required: ['success','data'], example: { success: true, data: { items: [{ id: 1, product_id: 'prod_01', created_at: '2025-09-12T09:00:00.000Z' }], total_items: 1 }, message: 'Wishlist retrieved successfully' } },
    CartResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            items: { type: 'array', items: { $ref: '#/components/schemas/CartItem' } },
            total: { type: 'number' }
          },
          required: ['items','total']
        },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: {
        success: true,
        data: { items: [{ id: 'ci_01', product_id: 'prod_01', quantity: 2, unit_price: 39.99, total: 79.98 }], total: 79.98 }
      }
    },
    PaymentRecord: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        order_id: { type: 'integer' },
        amount: { type: 'number' },
        status: { type: 'string' },
        provider: { type: 'string' },
        external_id: { type: 'string' },
        payment_method: { type: 'string' },
        created_at: { type: 'string', format: 'date-time' },
        updated_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','order_id','amount','status','provider']
    },
    SinglePaymentStatus: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            order_id: { type: 'integer' },
            payment: { $ref: '#/components/schemas/PaymentRecord' }
          },
          required: ['order_id']
        }
      },
      required: ['success','data'],
      example: { success: true, data: { order_id: 123, payment: { id: 10, order_id: 123, amount: 129.97, status: 'pending', provider: 'mercadopago', external_id: 'pref_XXX' } } }
    },
    UserPaymentsResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            payments: { type: 'array', items: { $ref: '#/components/schemas/PaymentRecord' } }
          },
          required: ['payments']
        }
      },
      required: ['success','data'],
      example: { success: true, data: { payments: [{ id: 10, order_id: 123, amount: 129.97, status: 'pending', provider: 'mercadopago', external_id: 'pref_XXX' }] } }
    },
    PaymentPreferenceResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            preference_id: { type: 'string' },
            init_point: { type: 'string' },
            payment_id: { type: 'integer' },
            amount: { type: 'number' }
          },
          required: ['preference_id','payment_id','amount']
        },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: { success: true, data: { preference_id: 'pref_123', init_point: 'https://mp/pay', payment_id: 55, amount: 129.97 }, message: 'Payment preference created successfully' }
    },
    RefundResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: { payment_id: { type: 'integer' } },
          required: ['payment_id']
        },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: { success: true, data: { payment_id: 55 }, message: 'Payment refunded successfully' }
    },
    ApiError: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        message: { type: 'string' },
        statusCode: { type: 'integer' },
        requestId: { type: 'string' },
        details: { type: 'object', additionalProperties: true }
      },
      example: {
        error: 'NOT_FOUND',
        message: 'Product not found',
        statusCode: 404,
        requestId: 'req_01HZX8Y8ABCD1234',
        details: { resource: 'product', id: 'prod_unknown' }
      }
    },
    OrderStatus: {
      type: 'string',
      description: 'Current lifecycle state of an order',
      enum: ['pending','payment_pending','paid','processing','shipped','delivered','cancelled','refunded']
    },
    Product: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string' },
        price: { type: 'number' },
        stock_quantity: { type: 'integer' },
        slug: { type: 'string' },
        created_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','name','price','stock_quantity'],
      example: {
        id: 'prod_01HZX8Y8ABCD1234',
        name: 'Camiseta Essentials',
        description: 'Camiseta de algodón orgánico de alta calidad',
        price: 39.99,
        stock_quantity: 120,
        slug: 'camiseta-essentials',
        created_at: '2025-09-01T10:12:45.000Z'
      }
    },
    Category: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        parent_id: { type: 'integer', nullable: true },
        created_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','name','slug'],
      example: {
        id: 10,
        name: 'Ropa Hombre',
        slug: 'ropa-hombre',
        description: 'Colección de prendas para hombre',
        parent_id: null,
        created_at: '2025-09-01T10:00:00.000Z'
      }
    },
    CartItem: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        product_id: { type: 'string' },
        quantity: { type: 'integer', minimum: 1 },
        unit_price: { type: 'number' },
        total: { type: 'number' }
      },
      required: ['id','product_id','quantity']
    },
    Address: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        line1: { type: 'string' },
        line2: { type: 'string' },
        city: { type: 'string' },
        state: { type: 'string' },
        country: { type: 'string' },
        postal_code: { type: 'string' },
        is_default: { type: 'boolean' }
      },
      required: ['id','line1','city','country','postal_code']
    },
    Order: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { $ref: '#/components/schemas/OrderStatus' },
        user_id: { type: 'string' },
        total: { type: 'number' },
        items: { type: 'array', items: { $ref: '#/components/schemas/CartItem' } },
        created_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','status','user_id','total'],
      example: {
        id: 'ord_01HZX8Y8EFGH5678',
        status: 'processing',
        user_id: 'user_01HZX8Y8AA11BB22',
        total: 129.97,
        items: [
          { id: 'oi_01', product_id: 'prod_01HZX8Y8ABCD1234', quantity: 2, unit_price: 39.99, total: 79.98 },
          { id: 'oi_02', product_id: 'prod_01HZX8Y8XYZT9900', quantity: 1, unit_price: 49.99, total: 49.99 }
        ],
        created_at: '2025-09-12T09:45:10.000Z'
      }
    },
    PaginationMeta: {
      type: 'object',
      properties: {
        total: { type: 'integer', minimum: 0 },
        page: { type: 'integer', minimum: 1 },
        limit: { type: 'integer', minimum: 1 },
        pages: { type: 'integer', minimum: 0 }
      },
      required: ['total','page','limit','pages']
    },
    PaginatedProducts: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
        meta: { $ref: '#/components/schemas/PaginationMeta' },
        message: { type: 'string' }
      },
      required: ['success','data','meta'],
      example: {
        success: true,
        data: [
          {
            id: 'prod_01HZX8Y8ABCD1234',
            name: 'Camiseta Essentials',
            description: 'Camiseta de algodón orgánico de alta calidad',
            price: 39.99,
            stock_quantity: 120,
            slug: 'camiseta-essentials',
            created_at: '2025-09-01T10:12:45.000Z'
          }
        ],
        meta: { total: 1, page: 1, limit: 10, pages: 1 },
        message: 'Products fetched successfully'
      }
    },
    PaginatedCategories: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
        meta: { $ref: '#/components/schemas/PaginationMeta' },
        message: { type: 'string' }
      },
      required: ['success','data','meta'],
      example: {
        success: true,
        data: [
          {
            id: 10,
            name: 'Ropa Hombre',
            slug: 'ropa-hombre',
            description: 'Colección de prendas para hombre',
            parent_id: null,
            created_at: '2025-09-01T10:00:00.000Z'
          }
        ],
        meta: { total: 1, page: 1, limit: 10, pages: 1 },
        message: 'Categories fetched successfully'
      }
    },
    PaginatedOrders: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'array', items: { $ref: '#/components/schemas/Order' } },
        meta: { $ref: '#/components/schemas/PaginationMeta' },
        message: { type: 'string' }
      },
      required: ['success','data','meta'],
      example: {
        success: true,
        data: [
          {
            id: 'ord_01HZX8Y8EFGH5678',
            status: 'processing',
            user_id: 'user_01HZX8Y8AA11BB22',
            total: 129.97,
            items: [
              { id: 'oi_01', product_id: 'prod_01HZX8Y8ABCD1234', quantity: 2, unit_price: 39.99, total: 79.98 }
            ],
            created_at: '2025-09-12T09:45:10.000Z'
          }
        ],
        meta: { total: 1, page: 1, limit: 10, pages: 1 },
        message: 'Orders fetched successfully'
      }
    },
    SingleProduct: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { $ref: '#/components/schemas/Product' },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: {
        success: true,
        data: {
          id: 'prod_01HZX8Y8ABCD1234',
          name: 'Camiseta Essentials',
          description: 'Camiseta de algodón orgánico de alta calidad',
          price: 39.99,
          stock_quantity: 120,
          slug: 'camiseta-essentials',
          created_at: '2025-09-01T10:12:45.000Z'
        },
        message: 'Product fetched successfully'
      }
    },
    SingleCategory: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { $ref: '#/components/schemas/Category' },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: {
        success: true,
        data: {
          id: 10,
          name: 'Ropa Hombre',
          slug: 'ropa-hombre',
          description: 'Colección de prendas para hombre',
          parent_id: null,
          created_at: '2025-09-01T10:00:00.000Z'
        },
        message: 'Category fetched successfully'
      }
    },
    SingleOrder: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { $ref: '#/components/schemas/Order' },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: {
        success: true,
        data: {
          id: 'ord_01HZX8Y8EFGH5678',
          status: 'processing',
          user_id: 'user_01HZX8Y8AA11BB22',
          total: 129.97,
          items: [
            { id: 'oi_01', product_id: 'prod_01HZX8Y8ABCD1234', quantity: 2, unit_price: 39.99, total: 79.98 },
            { id: 'oi_02', product_id: 'prod_01HZX8Y8XYZT9900', quantity: 1, unit_price: 49.99, total: 49.99 }
          ],
          created_at: '2025-09-12T09:45:10.000Z'
        },
        message: 'Order fetched successfully'
      }
    },
    OrderStatistics: {
      type: 'object',
      properties: {
        ordersByStatus: { type: 'object', additionalProperties: { type: 'integer' } },
        todayStats: {
          type: 'object',
          properties: {
            ordersCount: { type: 'integer' },
            totalSales: { type: 'number' },
            pendingOrders: { type: 'integer' }
          },
          required: ['ordersCount','totalSales','pendingOrders']
        },
        averageOrderValue: { type: 'number' },
        topProducts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              product: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  image_folder: { type: 'string' }
                },
                required: ['id','name']
              },
              totalQuantity: { type: 'integer' }
            },
            required: ['product','totalQuantity']
          }
        },
        generatedAt: { type: 'string', format: 'date-time' }
      },
      required: ['ordersByStatus','todayStats','averageOrderValue','topProducts','generatedAt'],
      example: {
        ordersByStatus: { pending: 5, processing: 2, shipped: 3, delivered: 10, cancelled: 1 },
        todayStats: { ordersCount: 3, totalSales: 259.94, pendingOrders: 1 },
        averageOrderValue: 86.65,
        topProducts: [
          { product: { id: 'prod_01', name: 'Camiseta Essentials', image_folder: 'products/camiseta-essentials' }, totalQuantity: 25 },
          { product: { id: 'prod_02', name: 'Jeans Slim Fit', image_folder: 'products/jeans-slim' }, totalQuantity: 18 }
        ],
        generatedAt: '2025-09-12T12:00:00.000Z'
      }
    },
    SingleOrderStatistics: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: { $ref: '#/components/schemas/OrderStatistics' },
        message: { type: 'string' }
      },
      required: ['success','data'],
      example: {
        success: true,
        data: {
          ordersByStatus: { pending: 5, processing: 2, shipped: 3, delivered: 10, cancelled: 1 },
          todayStats: { ordersCount: 3, totalSales: 259.94, pendingOrders: 1 },
          averageOrderValue: 86.65,
          topProducts: [
            { product: { id: 'prod_01', name: 'Camiseta Essentials' }, totalQuantity: 25 }
          ],
          generatedAt: '2025-09-12T12:00:00.000Z'
        },
        message: 'Statistics generated successfully'
      }
    }
  }
};

const definition = {
  openapi: '3.1.0',
  info: {
    title: 'E-commerce API Template',
    version: '1.0.0',
    description: 'Production-ready Node.js + Express + TypeScript e-commerce backend template. This OpenAPI spec is generated via swagger-jsdoc and kept minimal initially; extend schemas & responses incrementally.'
  },
  servers: [
    { url: '/api', description: 'Base API path (relative)' }
  ],
  tags: [
    { name: 'Auth', description: 'Authentication & user profile' },
    { name: 'Products', description: 'Product catalog operations' },
    { name: 'Categories', description: 'Category management' },
    { name: 'Cart', description: 'Shopping cart operations' },
    { name: 'Wishlist', description: 'Wishlist operations' },
    { name: 'Orders', description: 'Order operations' },
    { name: 'Addresses', description: 'Address book' },
  { name: 'Payments', description: 'Payment processing & webhooks (signature verification abstraction in place; MercadoPago stub, HMAC placeholder for Stripe)' },
    { name: 'Admin', description: 'Administrative operations' }
  ],
  components,
  security: [{ bearerAuth: [] }]
};

export const swaggerOptions = {
  definition,
  // We'll annotate route files with JSDoc blocks (/** @openapi ... */) progressively.
  apis: [
    'src/routes/*.ts',
  ]
};

export const openapiSpec = swaggerJSDoc(swaggerOptions);

export default openapiSpec;