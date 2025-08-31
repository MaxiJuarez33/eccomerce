// src/config/mercadopago.ts
import { MercadoPagoConfig, Payment, Preference, MerchantOrder } from 'mercadopago';
import dotenv from 'dotenv';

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
console.log('Configured URLs:', {
  frontendUrl,
  backendUrl,
  FRONTEND_URL: process.env.FRONTEND_URL,
  BACKEND_URL: process.env.BACKEND_URL
});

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
    
    console.log('Creating payment preference with frontendUrl:', frontendUrl);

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
    
    console.log('Final preference data:', JSON.stringify(preferenceData, null, 2));
    
    // CORRECCIÓN: El SDK v2 requiere { body: ... }
    const preference = await preferenceClient.create({ body: preferenceData });
    
    console.log('Preference created successfully:', {
      id: preference.id,
      init_point: preference.init_point
    });
    
    return preference as unknown as PreferenceResponseType;
  } catch (error: any) {
    console.error('Error creating payment preference:', {
      message: error.message,
      status: error.status,
      cause: error.cause,
      // Log the full error response if available
      response: error.response?.data || error.response
    });
    throw error;
  }
}

// Helper para buscar pagos por ID
export async function getPaymentById(paymentId: string): Promise<PaymentResponseType> {
  try {
    console.log(`Attempting to get payment details for ID: ${paymentId}`);
    console.log(`Using MercadoPago access token: ${process.env.MERCADOPAGO_ACCESS_TOKEN?.substring(0, 8)}...`);
    
    const paymentClient = new Payment(mercadopago);
    const payment = await paymentClient.get({ id: paymentId });
    
    console.log(`Payment details retrieved successfully:`, JSON.stringify(payment, null, 2));
    return payment as unknown as PaymentResponseType;
  } catch (error: any) {
    console.error(`Error getting payment with ID ${paymentId}:`, {
      message: error.message,
      status: error.status,
      cause: error.cause,
      response: error.response?.data || error.response
    });
    
    // Re-lanzamos el error para mejor manejo en la capa superior
    throw new Error(`Failed to retrieve payment from MercadoPago: ${error.message}`);
  }
}

// Helper para buscar orden por ID
export async function getMerchantOrderById(merchantOrderId: string): Promise<MerchantOrderResponseType> {
  try {
    console.log(`Attempting to get merchant order details for ID: ${merchantOrderId}`);
    console.log(`Using MercadoPago access token: ${process.env.MERCADOPAGO_ACCESS_TOKEN?.substring(0, 8)}...`);
    
    const merchantOrderClient = new MerchantOrder(mercadopago);
      // Intentar diferentes formatos de parámetros según la documentación de MercadoPago
    let response;
    try {
      // Formato principal para SDK v2
      response = await merchantOrderClient.get({ merchantOrderId });
    } catch (firstError: any) {
      console.warn(`Primary parameter format failed:`, firstError.message);
      // Si falla, relanzar el error ya que solo hay un formato válido
      throw firstError;
    }
    
    console.log(`Merchant order details retrieved successfully:`, JSON.stringify(response, null, 2));
    return response as unknown as MerchantOrderResponseType;
  } catch (error: any) {    console.error(`Error getting merchant order with ID ${merchantOrderId}:`, {
      message: error.message,
      status: error.status,
      cause: error.cause,
      response: error.response?.data || error.response,
      accessTokenPresent: !!process.env.MERCADOPAGO_ACCESS_TOKEN,
      accessTokenPrefix: process.env.MERCADOPAGO_ACCESS_TOKEN?.substring(0, 8),
      environment: process.env.NODE_ENV
    });
    
    // Agregar información específica sobre errores comunes
    if (error.message?.includes('Invalid caller_id')) {
      console.error('🚨 CREDENCIALES DE MERCADOPAGO INCORRECTAS:');
      console.error('- Verifica que estés usando el access_token correcto');
      console.error('- Para ambiente de prueba: usa credenciales de TEST');
      console.error('- Para ambiente de producción: usa credenciales de PRODUCCIÓN');
      console.error('- Verifica que la cuenta de MercadoPago tenga permisos adecuados');
      console.error('- Token actual empieza con:', process.env.MERCADOPAGO_ACCESS_TOKEN?.substring(0, 8));
    }
    
    // Re-lanzamos el error para mejor manejo en la capa superior
    throw new Error(`Failed to retrieve merchant order from MercadoPago: ${error.message}`);
  }
}

export default mercadopago;