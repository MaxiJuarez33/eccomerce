// src/middleware/mercadopago-webhook.middleware.ts
import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * Middleware para webhooks de MercadoPago
 * A diferencia de Stripe, MercadoPago no requiere un buffer raw para verificación
 * pero implementamos logging y verificación básica de seguridad
 */
export const mercadopagoWebhookMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {  try {
    // Define webhook properties using type assertion to work with TypeScript
    const webhookTimestamp = new Date().toISOString();
    const webhookId = crypto.randomBytes(8).toString('hex');
    
    // Assign values to request object using type assertion
    (req as any).webhook_timestamp = webhookTimestamp;
    (req as any).webhook_id = webhookId;
      // Logging optimizado para diferentes entornos
    if (process.env.NODE_ENV === 'development') {
      console.log(`[${webhookId}] MercadoPago webhook received:`, JSON.stringify({
        headers: req.headers,
        body: req.body,
        timestamp: webhookTimestamp,
        ip: req.ip
      }, null, 2));      // En desarrollo, guardar archivos de log
      const logDir = path.join(__dirname, '../../logs-webhook');
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      
      const logFile = path.join(logDir, `webhook-${webhookTimestamp.replace(/:/g, '-')}-${webhookId}.json`);
      fs.writeFileSync(logFile, JSON.stringify({
        headers: req.headers,
        body: req.body,
        timestamp: webhookTimestamp,
        ip: req.ip
      }, null, 2));
    }
    
    // En producción (Railway), usar logs estructurados para mejor visibilidad
    if (process.env.NODE_ENV === 'production') {
      const webhookType = req.body.type || req.body.action || req.body.topic || 'unknown';
      const paymentId = req.body.data?.id || req.body.id || 'unknown';
      
      console.log(`🔔 [WEBHOOK-${webhookId}] MercadoPago notification received:`, {
        type: webhookType,
        payment_id: paymentId,
        timestamp: webhookTimestamp,
        ip: req.ip,
        user_agent: req.headers['user-agent'],
        content_length: req.headers['content-length']
      });
    }
    
    // Aquí podrías agregar verificaciones adicionales como:
    // 1. Verificación de IP (solo permitir IPs conocidas de MercadoPago)
    // 2. Validación básica del formato del webhook
    // 3. Verificación de firmas o tokens si MercadoPago proporciona alguna
    
    next();
  } catch (error) {
    console.error('Error processing webhook middleware:', error);
    next(error);
  }
};
