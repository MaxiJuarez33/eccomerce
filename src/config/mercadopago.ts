// src/config/mercadopago.ts
import dotenv from 'dotenv';
import { MercadoPagoConfig, Payment, Preference, MerchantOrder } from 'mercadopago';

import { log } from './logger';

dotenv.config();

// Tipos personalizados para las respuestas de MercadoPago
type PreferenceResponseType = {
  id: string;
  init_point: string;
  sandbox_init_point: string;
  [key: string]: any;
};

type PaymentResponseType = {
  id: number;
  status: string;
  status_detail: string;
  external_reference?: string;
  [key: string]: any;
};

type MerchantOrderResponseType = {
  id: number;
  status: string;
  external_reference?: string;
  payments?: Array<{
    id: number;
    status: string;
    [key: string]: any;
  }>;
  [key: string]: any;
};

// Verificar que la clave de acceso esté disponible
if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
  throw new Error('MERCADOPAGO_ACCESS_TOKEN environment variable is required');
}

// Inicializar MercadoPago
const mercadopago = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
});

// URLs base - asegurar que no terminen con slash
const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:4321').replace(/\/$/, '');
const backendUrl = (process.env.BACKEND_URL || 'http://localhost:3000').replace(/\/$/, '');

// Log configured URLs for debugging
log.debug('MercadoPago configured URLs', { module: 'mercadopago', frontendUrl, backendUrl });

// Helper para crear una preferencia de pago
export async function createPaymentPreference(
  items: Array<{
    id: string | number;
    title: string;
    quantity: number;
    unit_price: number;
    description?: string;
    picture_url?: string;
  }>,
  metadata: Record<string, any> = {},
  payer: Record<string, any> = {}
): Promise<PreferenceResponseType> {
  try {
    const preferenceClient = new Preference(mercadopago);
    
    // Convertir los IDs numéricos a string para cumplir con la API de MercadoPago
    const formattedItems = items.map(item => ({
      id: String(item.id),
      title: item.title,
      description: item.description || item.title,
      quantity: item.quantity,
      unit_price: item.unit_price,
      picture_url: item.picture_url
    }));
    
  log.debug('Creating payment preference', { module: 'mercadopago', frontendUrl });

    // Create preference data with proper structure
    const preferenceData = {
      items: formattedItems,
      metadata,
      payer,
      back_urls: {
        success: `${frontendUrl}/order/success`,
        failure: `${frontendUrl}/order/failure`,
        pending: `${frontendUrl}/order/pending`
      },
      // Removing auto_return as it seems to be causing issues with MercadoPago API v2
      payment_methods: {
        excluded_payment_types: [],
        installments: 12
      },
      notification_url: `${backendUrl}/api/payments/webhook`,
      external_reference: metadata.order_id?.toString()
    };
    
  log.verbose('Preference payload', { module: 'mercadopago', preferenceData });
    
    // CORRECCIÓN: El SDK v2 requiere { body: ... }
    const preference = await preferenceClient.create({ body: preferenceData });
    
    log.info('Preference created', { module: 'mercadopago', id: (preference as any).id, init: (preference as any).init_point });
    
    return preference as unknown as PreferenceResponseType;
  } catch (error: any) {
    log.error('Error creating payment preference', { module: 'mercadopago', error: { message: error.message, status: error.status, cause: error.cause, response: error.response?.data || error.response } });
    throw error; // upstream handler decides response
  }
}

// Helper para buscar pagos por ID
export async function getPaymentById(paymentId: string): Promise<PaymentResponseType> {
  try {
    log.debug('Fetching payment', { module: 'mercadopago', paymentId });
    
    const paymentClient = new Payment(mercadopago);
    const payment = await paymentClient.get({ id: paymentId });
    
  log.info('Payment retrieved', { module: 'mercadopago', paymentId });
    return payment as unknown as PaymentResponseType;
  } catch (error: any) {
    log.error('Payment fetch failed', { module: 'mercadopago', paymentId, error: { message: error.message, status: error.status, cause: error.cause, response: error.response?.data || error.response } });
    throw new Error(`Failed to retrieve payment from MercadoPago: ${error.message}`);
  }
}

// Helper para buscar orden por ID
export async function getMerchantOrderById(merchantOrderId: string): Promise<MerchantOrderResponseType> {
  try {
    log.debug('Fetching merchant order', { module: 'mercadopago', merchantOrderId });
    
    const merchantOrderClient = new MerchantOrder(mercadopago);
      // Intentar diferentes formatos de parámetros según la documentación de MercadoPago
    let response;
    try {
      // Formato principal para SDK v2
      response = await merchantOrderClient.get({ merchantOrderId });
    } catch (firstError: any) {
      log.warn('Primary merchant order fetch attempt failed', { module: 'mercadopago', merchantOrderId, error: firstError.message });
      // Si falla, relanzar el error ya que solo hay un formato válido
      throw firstError;
    }
    log.info('Merchant order retrieved', { module: 'mercadopago', merchantOrderId });
    return response as unknown as MerchantOrderResponseType;
  } catch (error: any) {
    log.error('Merchant order fetch failed', { module: 'mercadopago', merchantOrderId, error: { message: error.message, status: error.status, cause: error.cause, response: error.response?.data || error.response, accessTokenPresent: !!process.env.MERCADOPAGO_ACCESS_TOKEN } });
    if (error.message?.includes('Invalid caller_id')) {
  log.critical('MercadoPago credentials invalid', undefined, { module: 'mercadopago', tokenPrefix: process.env.MERCADOPAGO_ACCESS_TOKEN?.substring(0, 8) });
    }
    throw new Error(`Failed to retrieve merchant order from MercadoPago: ${error.message}`);
  }
}

export default mercadopago;