// src/types/express.d.ts
import 'express';

declare global {
  namespace Express {
    interface Request {
      webhook_timestamp?: string;
      webhook_id?: string;
      rawBody?: Buffer; // Para webhooks de Stripe
      user?: { id: number; email: string; isAdmin: boolean }; // Para autenticación (compatible con auth.middleware)
      requestId?: string; // Para Winston middleware
    }
  }
}
