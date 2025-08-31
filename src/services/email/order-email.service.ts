import { IEmailService, OrderEmailData, EmailTemplate, EmailResult, ContactEmailData, ContactReplyEmailData, SalesNotificationEmailData } from './interfaces';
import { EmailServiceFactory } from './factory';

/**
 * Servicio de alto nivel para emails de órdenes
 * Maneja la lógica de negocio específica de Cezeta Solar
 */
export class OrderEmailService {
  private emailService: IEmailService;

  constructor(emailService?: IEmailService) {
    // Si no se proporciona, crear uno desde variables de entorno
    this.emailService = emailService || EmailServiceFactory.createFromEnv();
  }

  /**
   * Envía email de cancelación de orden
   */
  async sendOrderCancellationEmail(
    customerEmail: string,
    orderData: OrderEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending order cancellation email to ${customerEmail}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: customerEmail,
        templateId: EmailTemplate.ORDER_CANCELLED,
        templateData: {
          ...orderData,
          companyName: 'Cezeta Solar',
          supportEmail: 'ventas@cezetasolar.com'
        }
      });

      if (result.success) {
        console.log(`✅ Cancellation email sent successfully. MessageID: ${result.messageId}`);
      } else {
        console.error(`❌ Failed to send cancellation email: ${result.error}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending order cancellation email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía email de confirmación de orden
   */
  async sendOrderConfirmationEmail(
    customerEmail: string,
    orderData: OrderEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending order confirmation email to ${customerEmail}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: customerEmail,
        templateId: EmailTemplate.ORDER_CONFIRMED,
        templateData: {
          ...orderData,
          companyName: 'Cezeta Solar',
          supportEmail: 'ventas@cezetasolar.com'
        }
      });

      if (result.success) {
        console.log(`✅ Confirmation email sent successfully. MessageID: ${result.messageId}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending order confirmation email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía email de envío de orden
   */
  async sendOrderShippedEmail(
    customerEmail: string,
    orderData: OrderEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending order shipped email to ${customerEmail}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: customerEmail,
        templateId: EmailTemplate.ORDER_SHIPPED,
        templateData: {
          ...orderData,
          companyName: 'Cezeta Solar',
          supportEmail: 'ventas@cezetasolar.com'
        }
      });

      if (result.success) {
        console.log(`✅ Shipped email sent successfully. MessageID: ${result.messageId}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending order shipped email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía email personalizado
   */
  async sendCustomEmail(
    to: string,
    subject: string,
    htmlContent: string,
    textContent?: string
  ): Promise<EmailResult> {
    try {
      return await this.emailService.sendEmail({
        to,
        subject,
        html: htmlContent,
        text: textContent
      });

    } catch (error) {
      console.error('❌ Error sending custom email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía notificación al equipo de ventas sobre nuevo mensaje de contacto
   */
  async sendContactNotificationEmail(
    contactData: ContactEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending contact notification email for message #${contactData.messageId}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: 'ventas@cezetasolar.com',
        templateId: 'contact-notification',        templateData: {
          ...contactData,
          adminPanelUrl: 'https://cezetasolar.com/admin/'
        }
      });

      if (result.success) {
        console.log(`✅ Contact notification email sent successfully. MessageID: ${result.messageId}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending contact notification email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía confirmación al cliente que envió el mensaje de contacto
   */
  async sendContactConfirmationEmail(
    customerEmail: string,
    contactData: ContactEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending contact confirmation email to ${customerEmail}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: customerEmail,
        templateId: 'contact-confirmation',
        templateData: contactData
      });

      if (result.success) {
        console.log(`✅ Contact confirmation email sent successfully. MessageID: ${result.messageId}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending contact confirmation email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía respuesta del admin a una consulta de contacto
   */
  async sendContactReplyEmail(
    contactData: ContactReplyEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending admin reply email to ${contactData.email}`);      const result = await this.emailService.sendTemplatedEmail({
        to: contactData.email,
        templateId: EmailTemplate.CONTACT_REPLY,
        templateData: contactData
      });

      if (result.success) {
        console.log(`✅ Admin reply email sent successfully. MessageID: ${result.messageId}`);
      } else {
        console.error(`❌ Failed to send admin reply email: ${result.error}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending admin reply email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }  }

  /**
   * Envía notificación al equipo de ventas sobre nueva venta confirmada
   */
  async sendSalesNotificationEmail(
    salesData: SalesNotificationEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending sales notification email for order #${salesData.orderNumber}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: 'ventas@cezetasolar.com',
        templateId: EmailTemplate.SALES_NOTIFICATION,
        templateData: salesData
      });

      if (result.success) {
        console.log(`✅ Sales notification email sent successfully. MessageID: ${result.messageId}`);
      } else {
        console.error(`❌ Failed to send sales notification email: ${result.error}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending sales notification email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Valida que el servicio de email esté configurado correctamente
   */
  async validateEmailService(): Promise<boolean> {
    try {
      return await this.emailService.validateConfig();
    } catch (error) {
      console.error('❌ Email service validation failed:', error);
      return false;
    }
  }

  /**
   * Obtiene información del proveedor de email actual
   */
  getProviderInfo() {
    return this.emailService.getProviderInfo();
  }
  /**
   * Cambia el proveedor de email (para testing o cambio dinámico)
   */
  setEmailService(emailService: IEmailService) {
    this.emailService = emailService;
  }

  /**
   * Envía email de agradecimiento por la compra (al crear la orden)
   */
  async sendOrderThankYouEmail(
    customerEmail: string,
    orderData: OrderEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending order thank you email to ${customerEmail}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: customerEmail,
        templateId: EmailTemplate.ORDER_THANK_YOU,        templateData: {
          ...orderData,
          companyName: 'Cezeta Solar',
          supportEmail: 'ventas@cezetasolar.com',
          orderStatusUrl: orderData.orderStatusUrl || `${process.env.FRONTEND_URL}/orders/${orderData.orderId}/`
        }
      });

      if (result.success) {
        console.log(`✅ Thank you email sent successfully. MessageID: ${result.messageId}`);
      } else {
        console.error(`❌ Failed to send thank you email: ${result.error}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending order thank you email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }

  /**
   * Envía email de confirmación de pago (cuando se confirma el pago)
   */
  async sendOrderPaymentConfirmedEmail(
    customerEmail: string,
    orderData: OrderEmailData
  ): Promise<EmailResult> {
    try {
      console.log(`📧 Sending payment confirmation email to ${customerEmail}`);

      const result = await this.emailService.sendTemplatedEmail({
        to: customerEmail,
        templateId: EmailTemplate.ORDER_PAYMENT_CONFIRMED,        templateData: {
          ...orderData,
          companyName: 'Cezeta Solar',
          supportEmail: 'ventas@cezetasolar.com',
          orderStatusUrl: orderData.orderStatusUrl || `${process.env.FRONTEND_URL}/orders/${orderData.orderId}/`,
          paymentStatus: 'Aprobado',
          orderStatus: 'En proceso de envío'
        }
      });

      if (result.success) {
        console.log(`✅ Payment confirmation email sent successfully. MessageID: ${result.messageId}`);
      } else {
        console.error(`❌ Failed to send payment confirmation email: ${result.error}`);
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending payment confirmation email:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: this.emailService.getProviderInfo().name,
        timestamp: new Date()
      };
    }
  }  /**
   * Construye datos de orden desde una orden de la base de datos
   */
  static buildOrderEmailData(order: any, cancellationReason?: string, customerMessage?: string): OrderEmailData {
    const subtotal = parseFloat(order.subtotal || '0');
    const shippingAmount = parseFloat(order.shipping_amount || '0');
    const totalAmount = parseFloat(order.total_amount || '0');
      return {
      orderNumber: order.order_number || order.id?.toString() || 'N/A',
      orderId: order.id,
      customerName: `${order.users?.first_name || order.user?.first_name || ''} ${order.users?.last_name || order.user?.last_name || ''}`.trim() || 'Cliente',
      customerEmail: order.users?.email || order.user?.email || '',
      orderDate: order.created_at ? new Date(order.created_at).toLocaleDateString('es-AR') : '',
      subtotal: subtotal,
      totalAmount: totalAmount,
      shippingAmount: shippingAmount,
      currency: 'ARS',
      paymentMethod: order.payment_method || 'No especificado',
      paymentStatus: order.payment_status || 'Pendiente',
      items: order.order_items?.map((item: any) => ({
        name: item.products?.name || item.product?.name || 'Producto',
        quantity: item.quantity || 1,
        price: parseFloat(item.unit_price || item.price_at_time || '0'),
        total: (item.quantity || 1) * parseFloat(item.unit_price || item.price_at_time || '0'),
        sku: item.products?.sku || item.product?.sku,
        image: item.products?.image_folder || item.product?.image_folder ? 
          `/images/${item.products?.image_folder || item.product?.image_folder}` : undefined
      })) || [],
      shippingAddress: order.shipping_address ? 
        `${order.shipping_address.address_line1}, ${order.shipping_address.city}, ${order.shipping_address.state}` : 
        'Dirección no disponible',
      billingAddress: order.billing_address ? 
        `${order.billing_address.address_line1}, ${order.billing_address.city}, ${order.billing_address.state}` : 
        undefined,
      trackingNumber: order.tracking_number,
      estimatedDelivery: order.estimated_delivery ? 
        new Date(order.estimated_delivery).toLocaleDateString('es-AR') : undefined,
      cancellationReason,
      customerMessage,      supportEmail: 'ventas@cezetasolar.com',
      companyName: 'Cezeta Solar',
      companyLogo: process.env.COMPANY_LOGO_URL || '/images/logo.png',
      shippingThreshold: parseFloat(order.shipping_threshold || '0'),
      shippingCost: parseFloat(order.shipping_cost || '0'),
      orderStatusUrl: `${process.env.FRONTEND_URL || 'https://cezetasolar.com'}/orders/${order.id}/`
    };
  }
}
