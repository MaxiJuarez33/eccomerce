// eslint-disable-next-line @typescript-eslint/no-var-requires
const swaggerJSDoc = require('swagger-jsdoc');

// Basic reusable schema components can be extended later.
const components = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT'
    }
  },
  schemas: {
    ApiError: {
      type: 'object',
      properties: {
        error: { type: 'string' },
        message: { type: 'string' },
        statusCode: { type: 'integer' },
        requestId: { type: 'string' }
      }
    },
    Product: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string' },
        price: { type: 'number' },
        stock: { type: 'integer' },
        slug: { type: 'string' },
        created_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','name','price','stock']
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
        status: { type: 'string' },
        user_id: { type: 'string' },
        total: { type: 'number' },
        items: { type: 'array', items: { $ref: '#/components/schemas/CartItem' } },
        created_at: { type: 'string', format: 'date-time' }
      },
      required: ['id','status','user_id','total']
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
    { name: 'Addresses', description: 'Address book' }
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