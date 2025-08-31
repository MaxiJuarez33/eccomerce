// src/controllers/payment/webhook.controller.ts
import { Request, Response } from 'express';
import { createError } from '../../middleware/error.middleware';
import { supabase } from '../../config/supabase';
import { ApiResponse, PaymentStatus, OrderStatus } from '../../types';
import { getPaymentById, getMerchantOrderById } from '../../config/mercadopago';
import { getOrderEmailService } from '../../services/email';
import fs from 'fs';
import path from 'path';

// Directorio para logs de webhook - cambiado para evitar reinicio de nodemon
const logDir = path.join(__dirname, '../../../logs-webhook');

// Asegurar que existe el directorio de logs
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Función para registrar webhooks en un archivo para análisis posterior
function logWebhookEvent(event: any, source: string) {
  try {
    // En Railway, usar logs de consola en lugar de archivos para mejor visibilidad
    if (process.env.NODE_ENV === 'production') {
      console.log(`🔔 WEBHOOK [${source}] ${new Date().toISOString()}:`, JSON.stringify(event, null, 2));
    } else {
      // En desarrollo, mantener los archivos
      const timestamp = new Date().toISOString().replace(/:/g, '-');
      const logFile = path.join(logDir, `webhook-${timestamp}-${source}.json`);
      fs.writeFileSync(logFile, JSON.stringify(event, null, 2));
      console.log(`Webhook event logged to ${logFile}`);
    }
  } catch (error) {
    console.error('Error logging webhook event:', error);
  }
}

/**
 * Controlador para manejar webhooks de MercadoPago
 * Responde inmediatamente y procesa de forma asíncrona para evitar errores 502
 */
export const handleMercadoPagoWebhook = async (req: Request, res: Response): Promise<void> => {
  // Primero enviamos una respuesta rápida para evitar que el webhook falle con 502
  res.status(200).json({ 
    success: true,
    message: 'Webhook received, processing in background',
    received_at: new Date().toISOString()
  });

  // Procesamos el webhook de forma asíncrona después de responder
  try {
    // Registrar el webhook completo para análisis
    logWebhookEvent(req.body, 'mercadopago');
    console.log('MercadoPago webhook recibido:', JSON.stringify(req.body, null, 2));
    
    // MercadoPago puede enviar diferentes estructuras, verificamos y adaptamos
    let type, data;
    
    // MercadoPago puede enviar información en diferentes formatos
    if (req.body.type && req.body.data) {
      // Formato estándar
      type = req.body.type;
      data = req.body.data;
    } else if (req.body.action && req.body.data) {
      // Formato alternativo
      type = req.body.action;
      data = req.body.data;
    } else if (req.body.resource && req.body.topic) {
      // Otro formato posible
      type = req.body.topic;
      data = { id: req.body.resource.split('/').pop() };
    } else {
      // Log completo para depuración
      console.error('Formato de webhook no reconocido:', req.body);
      // Ya respondimos al webhook, así que aquí solo terminamos el procesamiento
      console.error('Webhook processing aborted: Unrecognized format');
      return;
    }
    
    console.log('Webhook procesado como:', { type, data });

    // Validar que tengamos la información necesaria
    if (!type || !data || !data.id) {
      console.error('Datos de notificación incompletos:', { type, data });
      // Ya respondimos al webhook, así que aquí solo terminamos el procesamiento
      console.error('Webhook processing aborted: Missing notification data');
      return;
    }    // Obtenemos el procesamiento sin transacciones pesadas de PostgreSQL
    try {
      // Procesar según el tipo de notificación
      if (type === 'payment') {
        // Obtener ID del pago desde la notificación
        const paymentId = data.id;
        
        let payment;
        try {
          // Obtener detalles del pago desde la API de MercadoPago
          payment = await getPaymentById(paymentId);
          console.log('Payment details:', JSON.stringify(payment, null, 2));
        } catch (error) {
          console.error(`Error retrieving payment details for ID ${paymentId}:`, error);
          console.error(`Webhook processing aborted: Error retrieving payment details for ID ${paymentId}`);
          return;
        }
          
        // Extraer orden_id de external_reference o metadata
        const orderId = payment.external_reference;
        
        if (!orderId) {
          console.error('Payment without order reference:', payment);
          console.error('Webhook processing aborted: Payment does not have order reference');
          return;
        }

        // Buscar la orden en la base de datos
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .select('id')
          .eq('id', orderId)
          .single();
        
        if (orderError || !orderData) {
          console.error(`Order with ID ${orderId} not found`);
          console.error(`Webhook processing aborted: Order with ID ${orderId} not found`);
          return;
        }

        // Buscar el pago en nuestra base de datos
        const { data: dbPayments, error: paymentError } = await supabase
          .from('payments')
          .select('id, status, external_id')
          .eq('order_id', orderId);
        
        if (paymentError) {
          console.error('Error fetching payments:', paymentError);
          return;
        }
        
        console.log(`Found ${dbPayments?.length || 0} payment records for order ${orderId}`);
        
        // Verificar si ya procesamos este pago previamente (evitar duplicados)
        const existingPayment = dbPayments?.find((p: any) => p.external_id === paymentId.toString());
        if (existingPayment && existingPayment.status === PaymentStatus.COMPLETED) {
          console.log(`Payment ${paymentId} already processed and completed. Skipping update.`);
          console.log('Webhook skipped (payment already completed)');
          return;
        }
        
        console.log(`Processing payment ${paymentId} with status ${payment.status}`);

        // Actualizar según el estado del pago
        switch (payment.status) {          case 'approved':
            // Actualizar el pago a completado
            await supabase
              .from('payments')
              .update({
                status: PaymentStatus.COMPLETED,
                updated_at: new Date().toISOString(),
                payment_data: payment
              })
              .eq('order_id', orderId);
            
            // Actualizar el estado de la orden - usar 'processing' en lugar de 'confirmed'
            await supabase
              .from('orders')
              .update({
                status: 'processing', // Cambio: usar string literal en lugar de OrderStatus.CONFIRMED
                payment_status: 'paid', // Cambio: también actualizar payment_status
                updated_at: new Date().toISOString()
              })
              .eq('id', orderId);
            
            console.log(`Order ${orderId} and payment updated to COMPLETED`);
            
            // Enviar email de confirmación de pago
            console.log(`📧 Sending payment confirmation email for order ${orderId}`);
            sendPaymentConfirmationEmail(orderId);
            
            break;
            
          case 'rejected':
          case 'cancelled':
            // Actualizar el pago a fallido
            await supabase
              .from('payments')
              .update({
                status: PaymentStatus.FAILED,
                updated_at: new Date().toISOString(),
                payment_data: payment
              })
              .eq('order_id', orderId);
            console.log(`Order ${orderId} payment updated to FAILED`);
            break;
            
          case 'in_process':
          case 'pending':
            // Actualizar el pago a procesando
            await supabase
              .from('payments')
              .update({
                status: PaymentStatus.PROCESSING,
                updated_at: new Date().toISOString(),
                payment_data: payment
              })
              .eq('order_id', orderId);
            console.log(`Order ${orderId} payment updated to PROCESSING`);            break;
            
          default:
            console.log(`Unhandled payment status: ${payment.status}`);        }
      } else if (type === 'merchant_order') {
        // Procesar órdenes de comercio (se reciben cuando un pago está completo)
        const merchantOrderId = data.id;
        console.log(`✅ Processing merchant_order event for ID: ${merchantOrderId}`);
        
        // Implementar un mecanismo de timeout sencillo sin race conditions
        let merchantOrder;
        try {
          // Establecer un tiempo límite razonable para la API externa
          const abortController = new AbortController();
          const timeoutId = setTimeout(() => {
            abortController.abort();
          }, 15000); // 15 segundos de timeout          
          // Obtener detalles de la orden de MercadoPago 
          merchantOrder = await getMerchantOrderById(merchantOrderId);
          clearTimeout(timeoutId);
          
          // Reactivamos la escritura a disco ya que nodemon está configurado para ignorar estos directorios
          const webhookLogFile = path.join(logDir, `merchant-order-${merchantOrderId}-${new Date().toISOString().replace(/:/g, '-')}.json`);
          fs.writeFileSync(webhookLogFile, JSON.stringify(merchantOrder, null, 2));
          console.log(`Merchant order details saved to ${webhookLogFile}`);
          
          console.log('Merchant order details:', JSON.stringify(merchantOrder, null, 2));
        } catch (error) {
          console.error(`Error retrieving merchant order details for ID ${merchantOrderId}:`, error);
          console.error('Webhook processing aborted: Error retrieving merchant order details');
          return;
        }
        
        // Extraer orden_id de external_reference
        const orderId = merchantOrder.external_reference;
        
        if (!orderId) {
          console.error('Merchant order without order reference:', merchantOrder);
          console.error('Webhook processing aborted: Merchant order does not have order reference');
          return;
        }
          // Si todos los pagos están aprobados, confirmar la orden
        if (merchantOrder && merchantOrder.payments && Array.isArray(merchantOrder.payments)) {
          const hasPayments = merchantOrder.payments.length > 0;
          const allApproved = hasPayments && merchantOrder.payments.every(
            (payment: { status: string }) => payment.status === 'approved'
          );          if (allApproved) {
            await supabase
              .from('orders')
              .update({
                status: 'processing', // Cambio: usar string literal en lugar de OrderStatus.CONFIRMED
                payment_status: 'paid', // Cambio: también actualizar payment_status
                updated_at: new Date().toISOString()
              })
              .eq('id', orderId);
            
            // También actualizar el pago asociado
            await supabase
              .from('payments')
              .update({
                status: PaymentStatus.COMPLETED,
                updated_at: new Date().toISOString()
              })
              .eq('order_id', orderId);
            
            console.log(`Order ${orderId} confirmed via merchant_order webhook`);
            
            // Enviar email de confirmación de pago
            console.log(`📧 Sending payment confirmation email for order ${orderId} (via merchant_order)`);
            sendPaymentConfirmationEmail(orderId);
          }
        }
      }

      // Ya enviamos la respuesta al inicio de la función, así que aquí solo registramos que se completó
      console.log('Webhook processed successfully at:', new Date().toISOString());
    } catch (error) {
      console.error('Error processing webhook:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Webhook processing failed with error:', errorMessage);
    }} catch (error) {
    console.error('Webhook error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    // Ya enviamos la respuesta al inicio de la función, así que aquí solo registramos el error
    console.error('Webhook handling failed with error:', errorMessage);
    
    // Aún en caso de error, no devolvemos un error HTTP al cliente de MercadoPago
    // ya que ya respondimos con 200 y el cliente ya no está esperando la respuesta
  }
  
  // Log para confirmar que el procesamiento del webhook ha finalizado
  console.log(`Webhook processing completed at ${new Date().toISOString()}`);
};

// Función helper para enviar email de confirmación de pago
async function sendPaymentConfirmationEmail(orderId: string) {
  try {
    // Obtener datos completos de la orden con usuario, productos y direcciones
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        users!inner(email, first_name, last_name),        order_items(
          *,
          products(name, price, sku, image_folder)
        ),
        shipping_address:addresses!shipping_address_id(
          address_line1,
          city,
          state
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !orderData) {
      console.error(`❌ Could not get order data for email: ${orderError?.message}`);
      return;
    }

    const user = orderData.users;
    const orderItems = orderData.order_items || [];

    // Preparar dirección de envío
    let shippingAddressText = 'Dirección no disponible';
    if (orderData.shipping_address) {
      shippingAddressText = `${orderData.shipping_address.address_line1}, ${orderData.shipping_address.city}, ${orderData.shipping_address.state}`;
    }    // Preparar datos del email
    const orderEmailData = {
      orderNumber: orderData.order_number,
      orderId: orderData.id,
      customerName: `${user.first_name} ${user.last_name}`,customerEmail: user.email,
      orderDate: new Date(orderData.created_at).toLocaleString('es-AR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Argentina/Buenos_Aires'
      }),
      totalAmount: orderData.total_amount,
      subtotal: orderData.subtotal,
      currency: 'ARS',      items: orderItems.map((item: any) => ({
        name: item.products?.name || 'Producto',
        quantity: item.quantity,
        price: item.products?.price || item.unit_price || item.price_at_time || 0,
        total: item.quantity * (item.products?.price || item.unit_price || item.price_at_time || 0),
        sku: item.products?.sku || `SKU-${item.product_id}`,
        image: item.products?.image_folder ? `/images/${item.products.image_folder}/thumbnail.jpg` : undefined
      })),
      shippingAmount: orderData.shipping_amount || 0,
      shippingAddress: shippingAddressText,
      paymentMethod: orderData.payment_method === 'mercadopago' ? 'MercadoPago' : (orderData.payment_method || 'MercadoPago'),
      paymentStatus: 'confirmed',
      supportEmail: 'ventas@cezetasolar.com',
      companyName: 'Cezeta Solar',
      shippingThreshold: orderData.shipping_threshold,
      shippingCost: orderData.shipping_cost
    };    // Enviar email de forma asíncrona (no-bloqueante)
    const emailService = getOrderEmailService();
    emailService.sendOrderPaymentConfirmedEmail(user.email, orderEmailData)
      .then(result => {
        if (result.success) {
          console.log(`✅ Payment confirmation email sent for order ${orderData.order_number}`);
        } else {
          console.warn(`⚠️ Payment confirmation email failed for order ${orderData.order_number}: ${result.error}`);
        }
      })
      .catch(error => {
        console.error(`❌ Error sending payment confirmation email for order ${orderData.order_number}:`, error);
      });

    // Enviar notificación de venta al equipo de ventas
    const salesNotificationData = {
      orderNumber: orderData.order_number,
      orderId: orderData.id,
      orderDate: new Date(orderData.created_at).toLocaleString('es-AR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Argentina/Buenos_Aires'
      }),
      customerName: `${user.first_name} ${user.last_name}`,
      customerEmail: user.email,
      customerPhone: user.phone || undefined,      items: orderEmailData.items,
      subtotal: orderEmailData.subtotal,
      shippingAmount: orderEmailData.shippingAmount,
      total: orderEmailData.totalAmount,
      shippingAddress: orderEmailData.shippingAddress,
      paymentMethod: orderEmailData.paymentMethod,
      paymentStatus: 'Confirmado',
      adminPanelUrl: 'https://cezetasolar.com/admin/',
      companyName: 'Cezeta Solar'
    };

    emailService.sendSalesNotificationEmail(salesNotificationData)
      .then(result => {
        if (result.success) {
          console.log(`✅ Sales notification email sent for order ${orderData.order_number}`);
        } else {
          console.warn(`⚠️ Sales notification email failed for order ${orderData.order_number}: ${result.error}`);
        }
      })
      .catch(error => {
        console.error(`❌ Error sending sales notification email for order ${orderData.order_number}:`, error);
      });

  } catch (emailError) {
    console.error(`❌ Non-critical error preparing emails for order ${orderId}:`, emailError);
  }
}
