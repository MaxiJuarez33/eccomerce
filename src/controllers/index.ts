// src/controllers/index.ts
// Este archivo sirve como punto de entrada a todos los controladores

// Auth controllers (Supabase)
export * from './auth-supabase.controller';

// Product controllers (Supabase)
export * from './product-supabase.controller';

// Cart controllers
export * from './cart.controller';

// Order controllers
export * from './order.controller';

// Address controllers
export * from './address.controller';

// Payment controllers
export * from './payment/mercadopago.controller';
export * from './payment/status.controller';
export * from './payment/webhook.controller';
export * from './payment/webhook.controller';