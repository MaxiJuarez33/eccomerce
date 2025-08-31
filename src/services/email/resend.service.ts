import { Resend } from 'resend';
import {
  IEmailService,
  SendEmailParams,
  SendTemplatedEmailParams,
  EmailResult,
  ProviderInfo,
  EmailServiceConfig,
  EmailServiceError,
  EmailConfigurationError,
  EmailDeliveryError
} from './interfaces';

export class ResendEmailService implements IEmailService {
  private resend: Resend;
  private config: EmailServiceConfig;

  constructor(config: EmailServiceConfig) {
    this.config = config;
    
    if (!config.apiKey) {
      throw new EmailConfigurationError('Resend API key is required', 'resend');
    }

    this.resend = new Resend(config.apiKey);
  }

  // Helper method to get company name from environment
  private getCompanyName(): string {
    return process.env.COMPANY_NAME || 'Your Company';
  }

  // Helper method to get company email
  private getCompanyEmail(): string {
    return process.env.COMPANY_EMAIL || 'contact@yourcompany.com';
  }

  // Helper method to get company phone
  private getCompanyPhone(): string {
    return process.env.COMPANY_PHONE || '+1234567890';
  }

  // Helper method to get company hours
  private getCompanyHours(): string {
    return process.env.COMPANY_HOURS || 'Monday to Friday 9:00-18:00';
  }
  async sendEmail(params: SendEmailParams): Promise<EmailResult> {
    try {
      if (this.config.enableLogging) {
        console.log('📧 Sending email via Resend:', {
          to: params.to,
          subject: params.subject,
          provider: 'resend'
        });
      }

      // Preparar el payload para Resend con validaciones
      const emailPayload: any = {
        from: params.from || `${this.config.fromName} <${this.config.fromEmail}>`,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject
      };

      // Agregar contenido (al menos uno requerido)
      if (params.html) {
        emailPayload.html = params.html;
      }
      if (params.text) {
        emailPayload.text = params.text;
      }
      
      // Si no hay contenido, usar texto vacío
      if (!params.html && !params.text) {
        emailPayload.text = '';
      }

      // Agregar campos opcionales solo si existen
      if (params.cc && params.cc.length > 0) {
        emailPayload.cc = params.cc;
      }
      if (params.bcc && params.bcc.length > 0) {
        emailPayload.bcc = params.bcc;
      }
      if (this.config.replyTo) {
        emailPayload.replyTo = this.config.replyTo;
      }

      if (this.config.enableLogging) {
        console.log('📧 Email payload details:', {
          from: emailPayload.from,
          to: emailPayload.to,
          subject: emailPayload.subject,
          hasHtml: !!emailPayload.html,
          hasText: !!emailPayload.text
        });
      }const result = await this.resend.emails.send(emailPayload);

      if (result.error) {
        const errorMessage = result.error.message || JSON.stringify(result.error);
        if (this.config.enableLogging) {
          console.error('❌ Resend API Error:', result.error);
        }
        throw new EmailDeliveryError(
          `Failed to send email: ${errorMessage}`,
          'resend',
          result.error
        );
      }

      if (this.config.enableLogging) {
        console.log('✅ Email sent successfully via Resend:', result.data?.id);
      }

      return {
        success: true,
        messageId: result.data?.id,
        provider: 'resend',
        timestamp: new Date()
      };

    } catch (error) {
      if (error instanceof EmailServiceError) {
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (this.config.enableLogging) {
        console.error('❌ Resend email failed:', errorMessage);
      }

      throw new EmailDeliveryError(
        `Resend delivery failed: ${errorMessage}`,
        'resend',
        error
      );
    }
  }

  async sendTemplatedEmail(params: SendTemplatedEmailParams): Promise<EmailResult> {
    // Para esta implementación, usaremos HTML templates en lugar de templates de Resend
    // porque los templates de Resend requieren configuración adicional en su dashboard
    
    try {
      const htmlTemplate = await this.getTemplateHtml(params.templateId, params.templateData);
      
      return await this.sendEmail({
        to: params.to,
        from: params.from,
        subject: this.getTemplateSubject(params.templateId, params.templateData),
        html: htmlTemplate,
        cc: params.cc,
        bcc: params.bcc
      });

    } catch (error) {
      throw new EmailDeliveryError(
        `Template email failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'resend',
        error
      );
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      // Verificar que la API key funciona haciendo una llamada simple
      const domains = await this.resend.domains.list();
      return !domains.error;
    } catch (error) {
      if (this.config.enableLogging) {
        console.error('❌ Resend config validation failed:', error);
      }
      return false;
    }
  }

  getProviderInfo(): ProviderInfo {
    return {
      name: 'Resend',
      version: '1.0.0',
      features: [
        'Simple API',
        'High deliverability',
        'Built-in analytics',
        'Domain verification',
        'React email support'
      ],
      isConfigured: !!this.config.apiKey
    };  }

  // Métodos privados para templates
  private async getTemplateHtml(templateId: string, data: Record<string, any>): Promise<string> {
    switch (templateId) {
      case 'order-cancelled':
        return this.buildOrderCancelledTemplate(data);      case 'order-confirmed':
        return this.buildOrderConfirmedTemplate(data);      case 'order-thank-you':
        return this.buildOrderThankYouTemplate(data);
      case 'order-payment-confirmed':
        return this.buildOrderPaymentConfirmedTemplate(data);
      case 'order-shipped':
        return this.buildOrderShippedTemplate(data);
      case 'contact-notification':
        return this.buildContactNotificationTemplate(data);      case 'contact-confirmation':
        return this.buildContactConfirmationTemplate(data);      case 'contact-reply':
        return this.buildContactReplyTemplate(data);
      case 'sales-notification':
        return this.buildSalesNotificationTemplate(data);
      default:
        throw new Error(`Template ${templateId} not found`);
    }
  }
  private getTemplateSubject(templateId: string, data: Record<string, any>): string {
    switch (templateId) {
      case 'order-cancelled':
        return `Orden #${data.orderNumber} - Cancelación`;      case 'order-confirmed':
        return `Orden #${data.orderNumber} - Confirmada`;
      case 'order-thank-you':
        return `¡Gracias por tu compra! - Orden #${data.orderNumber}`;
      case 'order-payment-confirmed':
        return `¡Pago confirmado! - Orden #${data.orderNumber}`;
      case 'order-shipped':
        return `Orden #${data.orderNumber} - Enviada`;
      case 'contact-notification':
        return `Nuevo mensaje de contacto - ${data.inquiryType}`;      case 'contact-confirmation':
        return `Confirmación de mensaje recibido - ${this.getCompanyName()}`;
      case 'contact-reply':
        return data.subject || `Respuesta a tu consulta - ${this.getCompanyName()}`;
      case 'sales-notification':
        return `🎉 Nueva Venta Confirmada - Orden #${data.orderNumber}`;
      default:
        return `Notificación de ${this.getCompanyName()}`;
    }
  }

  private buildOrderCancelledTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Orden Cancelada</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #f8f9fa; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .button { background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
            .alert { background: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${this.getCompanyName()}</h1>
          </div>
          
          <div class="content">
            <h2>Orden Cancelada</h2>
            
            <div class="alert">
              <strong>Tu orden #${data.orderNumber} ha sido cancelada</strong>
            </div>
            
            <p>Estimado/a ${data.customerName},</p>
            
            <p>Lamentamos informarte que tu orden ha sido cancelada.</p>
            
            <p><strong>Razón de la cancelación:</strong><br>
            ${data.cancellationReason}</p>
            
            ${data.customerMessage ? `
              <p><strong>Mensaje adicional:</strong><br>
              ${data.customerMessage}</p>
            ` : ''}
            
            <h3>Detalles de la orden:</h3>
            <ul>
              <li><strong>Número de orden:</strong> #${data.orderNumber}</li>
              <li><strong>Fecha:</strong> ${data.orderDate}</li>
              <li><strong>Total:</strong> $${data.totalAmount} ${data.currency || 'ARS'}</li>
            </ul>            ${data.items && data.items.length > 0 ? `
              <h3>Productos:</h3>
              <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
                ${data.items.map((item: any) => `
                  <tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 10px;">
                      <table style="width: 100%; border: none; border-collapse: collapse;">
                        <tr>
                          ${item.image ? `<td style="width: 50px; vertical-align: top; padding-right: 10px;"><img src="${process.env.FRONTEND_URL || 'https://yourcompany.com'}${item.image}" alt="${item.name}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 3px; border: 1px solid #ddd; display: block;" onerror="this.style.display='none'"></td>` : ''}
                          <td style="vertical-align: top;">
                            <strong>${item.name}</strong><br>
                            <small>Cantidad: ${item.quantity} - $${item.price?.toLocaleString('es-AR')}</small>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                `).join('')}
              </table>
            ` : ''}
              <p>Si tienes alguna pregunta, no dudes en contactarnos:</p>
            <p>📧 Email: ${this.getCompanyEmail()}<br>
            📱 Teléfono: ${this.getCompanyPhone()}</p>
            
            <p>Gracias por elegirnos.</p>
            
            <p>Saludos,<br>
            El equipo de ${this.getCompanyName()}</p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()}. Todos los derechos reservados.</p>
          </div>
        </body>
      </html>
    `;
  }

  private buildOrderConfirmedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Orden Confirmada</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #28a745; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>✅ Orden Confirmada</h1>
          </div>
          
          <div class="content">
            <div class="success">
              <strong>¡Tu orden #${data.orderNumber} ha sido confirmada!</strong>
            </div>
            
            <p>Estimado/a ${data.customerName},</p>
            
            <p>¡Gracias por tu compra! Tu orden ha sido confirmada y la estamos preparando para el envío.</p>
            
            <h3>Detalles de la orden:</h3>
            <ul>
              <li><strong>Número de orden:</strong> #${data.orderNumber}</li>
              <li><strong>Fecha:</strong> ${data.orderDate}</li>
              <li><strong>Total:</strong> $${data.totalAmount} ${data.currency || 'ARS'}</li>
            </ul>
            
            <p>Te mantendremos informado sobre el estado de tu envío.</p>
            
            <p>Saludos,<br>
            El equipo de ${this.getCompanyName()}</p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()}. Todos los derechos reservados.</p>
          </div>
        </body>
      </html>
    `;
  }

  private buildOrderShippedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Orden Enviada</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #17a2b8; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .info { background: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>📦 Orden Enviada</h1>
          </div>
          
          <div class="content">
            <div class="info">
              <strong>Tu orden #${data.orderNumber} está en camino!</strong>
            </div>
            
            <p>Estimado/a ${data.customerName},</p>
            
            <p>¡Buenas noticias! Tu orden ha sido enviada y está en camino hacia ti.</p>
            
            ${data.trackingNumber ? `
              <p><strong>Número de seguimiento:</strong> ${data.trackingNumber}</p>
            ` : ''}
            
            ${data.estimatedDelivery ? `
              <p><strong>Entrega estimada:</strong> ${data.estimatedDelivery}</p>
            ` : ''}
            
            <h3>Detalles del envío:</h3>
            <ul>
              <li><strong>Número de orden:</strong> #${data.orderNumber}</li>
              <li><strong>Dirección:</strong> ${data.shippingAddress}</li>
            </ul>
            
            <p>Te notificaremos cuando tu pedido haya sido entregado.</p>
            
            <p>Saludos,<br>
            El equipo de ${this.getCompanyName()}</p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()}. Todos los derechos reservados.</p>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Template para notificar al equipo de ventas sobre nuevo mensaje de contacto
   */
  private buildContactNotificationTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Nuevo Mensaje de Contacto</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .info-box { background: #e3f2fd; border: 1px solid #bbdefb; color: #0d47a1; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .customer-info { background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .message-box { background: #fff8e1; border: 1px solid #ffecb3; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .priority { color: #d32f2f; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>📬 Nuevo Mensaje de Contacto</h1>
          </div>
          
          <div class="content">
            <div class="info-box">
              <strong>📧 Tienes un nuevo mensaje de contacto desde el sitio web</strong>
            </div>
            
            <div class="customer-info">
              <h3>Información del Cliente:</h3>
              <ul>
                <li><strong>Nombre:</strong> ${data.firstName} ${data.lastName}</li>
                <li><strong>Email:</strong> ${data.email}</li>
                ${data.phone ? `<li><strong>Teléfono:</strong> ${data.phone}</li>` : ''}
                ${data.company ? `<li><strong>Empresa:</strong> ${data.company}</li>` : ''}
                <li><strong>Tipo de consulta:</strong> ${data.inquiryType}</li>
                <li><strong>Fecha:</strong> ${data.submittedAt}</li>
                <li><strong>ID del mensaje:</strong> #${data.messageId}</li>
              </ul>
            </div>
            
            <div class="message-box">
              <h3>Mensaje del Cliente:</h3>
              <p style="white-space: pre-line;">${data.message}</p>
            </div>
            
            <div class="info-box">
              <p><strong>Próximos pasos:</strong></p>
              <ul>
                <li>Responder al cliente en un plazo máximo de 24 horas</li>
                <li>Marcar como leído en el panel de administración</li>
                <li>Hacer seguimiento según el tipo de consulta</li>
              </ul>
            </div>
            
            <p style="text-align: center;">
              <a href="${data.adminPanelUrl || '#'}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">
                Ver en Panel Admin
              </a>
            </p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()} - Sistema de Gestión</p>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Template de confirmación para el cliente que envió el mensaje
   */
  private buildContactConfirmationTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Mensaje Recibido - ${this.getCompanyName()}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #28a745; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .summary-box { background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid #007bff; }
            .contact-info { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>✅ Mensaje Recibido</h1>
          </div>
          
          <div class="content">
            <div class="success">
              <strong>¡Tu mensaje ha sido recibido correctamente!</strong>
            </div>
            
            <p>Estimado/a ${data.firstName},</p>
            
            <p>Gracias por contactarte con <strong>${this.getCompanyName()}</strong>. Hemos recibido tu mensaje y nuestro equipo se pondrá en contacto contigo a la brevedad.</p>
            
            <div class="summary-box">
              <h3>Resumen de tu consulta:</h3>
              <ul>
                <li><strong>Tipo de consulta:</strong> ${data.inquiryType}</li>
                <li><strong>Fecha de envío:</strong> ${data.submittedAt}</li>
                <li><strong>Número de referencia:</strong> #${data.messageId}</li>
              </ul>
            </div>
            
            <div class="contact-info">
              <h3>📞 Información de Contacto:</h3>
              <ul>                <li><strong>Email:</strong> ${this.getCompanyEmail()}</li>
                <li><strong>WhatsApp:</strong> +54 3564 389170</li>
                <li><strong>Horario de atención:</strong> Lunes a Viernes 8:00-18:00, Sábados 9:00-13:00</li>
              </ul>
            </div>
            
            <p><strong>Tiempo estimado de respuesta:</strong> 24 horas hábiles</p>
            
            <p>Si tienes alguna urgencia, no dudes en contactarnos directamente por WhatsApp.</p>
            
            <p>¡Esperamos poder ayudarte con tu proyecto de energía solar!</p>
            
            <p>Saludos cordiales,<br>
            <strong>El equipo de ${this.getCompanyName()}</strong></p>          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()}. Todos los derechos reservados.</p>
            <p>Este es un mensaje automático, por favor no responder a este email.</p>
          </div>
        </body>
      </html>
    `;
  }

  private buildOrderThankYouTemplate(data: any): string {    const items = data.items?.map((item: any) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">
          <table style="width: 100%; border: none; border-collapse: collapse;">
            <tr>
              ${item.image ? `<td style="width: 70px; vertical-align: top; padding-right: 15px;"><img src="${process.env.FRONTEND_URL || 'https://yourcompany.com'}${item.image}" alt="${item.name}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 5px; border: 1px solid #ddd; display: block;" onerror="this.style.display='none'"></td>` : ''}
              <td style="vertical-align: top;">
                <strong>${item.name}</strong><br>
                ${item.sku ? `SKU: ${item.sku}<br>` : ''}
                Cantidad: ${item.quantity}
              </td>
            </tr>
          </table>
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; vertical-align: top;">
          $${item.price?.toLocaleString('es-AR')} c/u<br>
          <strong>$${item.total?.toLocaleString('es-AR')}</strong>
        </td>
      </tr>
    `).join('') || '';

    const shippingInfo = data.shippingAmount > 0 ? 
      `<tr><td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee;"><strong>Envío:</strong></td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee;"><strong>$${data.shippingAmount?.toLocaleString('es-AR')}</strong></td></tr>` :
      `<tr><td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee; color: #28a745;"><strong>Envío GRATUITO</strong></td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee; color: #28a745;"><strong>$0</strong></td></tr>`;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>¡Gracias por tu compra!</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #28a745; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .order-details { background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .items-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            .total-row { background: #f0f0f0; font-weight: bold; }
            .button { background: #007bff; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 15px 0; }
            .success { color: #28a745; font-weight: bold; }
            .warning { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>¡Gracias por tu compra!</h1>
            <p>Tu pedido ha sido recibido exitosamente</p>
          </div>
          
          <div class="content">
            <h2>Hola ${data.customerName},</h2>
            <p>¡Muchas gracias por elegirnos! Hemos recibido tu pedido y está siendo procesado.</p>
            
            <div class="order-details">
              <h3>📋 Detalles del Pedido</h3>
              <p><strong>Número de Orden:</strong> #${data.orderNumber}</p>
              <p><strong>Fecha:</strong> ${data.orderDate}</p>
              <p><strong>Método de Pago:</strong> ${data.paymentMethod}</p>
            </div>

            <h3>🛒 Productos Solicitados</h3>
            <table class="items-table">
              <thead>
                <tr style="background: #f0f0f0;">
                  <th style="padding: 10px; text-align: left;">Producto</th>
                  <th style="padding: 10px; text-align: right;">Precio</th>
                </tr>
              </thead>
              <tbody>
                ${items}
                <tr><td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee;"><strong>Subtotal:</strong></td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee;"><strong>$${data.subtotal?.toLocaleString('es-AR')}</strong></td></tr>
                ${shippingInfo}
                <tr class="total-row"><td style="padding: 15px; text-align: right;"><strong>TOTAL:</strong></td><td style="padding: 15px; text-align: right; font-size: 18px;"><strong>$${data.totalAmount?.toLocaleString('es-AR')}</strong></td></tr>
              </tbody>
            </table>

            <div class="warning">
              <h4>⏳ Esperando Confirmación de Pago</h4>
              <p>Tu pedido está pendiente de confirmación de pago. Te enviaremos otro email cuando el pago sea procesado y tu pedido entre en preparación.</p>
            </div>

            <h3>🚚 Información de Envío</h3>
            <p><strong>Dirección de Envío:</strong><br>${data.shippingAddress}</p>
            ${data.shippingAmount === 0 ? '<p class="success">🎉 ¡Tu pedido califica para envío GRATUITO!</p>' : '<p>El envío será calculado y confirmado en las próximas horas.</p>'}

            <div style="text-align: center; margin: 25px 0;">
              <a href="${data.orderStatusUrl}" class="button">🔍 Seguir mi Pedido</a>
            </div>            <h3>📞 ¿Necesitas Ayuda?</h3>
            <p>Si tienes alguna pregunta sobre tu pedido, no dudes en contactarnos:</p>
            <ul>              <li>📧 Email: ${data.supportEmail}</li>
              <li>📱 WhatsApp: +54 3564 389170</li>
              <li>🕒 Horario de atención: ${this.getCompanyHours()}</li>
            </ul>

            <p><strong>¡Gracias por confiar en nosotros!</strong></p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()}. Todos los derechos reservados.</p>
            <p>Este es un mensaje automático, por favor no responder a este email.</p>
          </div>
        </body>
      </html>
    `;
  }

  private buildOrderPaymentConfirmedTemplate(data: any): string {    const items = data.items?.map((item: any) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #eee;">
          <table style="width: 100%; border: none; border-collapse: collapse;">
            <tr>
              ${item.image ? `<td style="width: 60px; vertical-align: top; padding-right: 12px;"><img src="${process.env.FRONTEND_URL || 'https://yourcompany.com'}${item.image}" alt="${item.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px; border: 1px solid #ddd; display: block;" onerror="this.style.display='none'"></td>` : ''}
              <td style="vertical-align: top;">
                <strong>${item.name}</strong><br>
                Cantidad: ${item.quantity}
              </td>
            </tr>
          </table>
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right; vertical-align: top;">
          $${item.total?.toLocaleString('es-AR')}
        </td>
      </tr>
    `).join('') || '';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>¡Pago Confirmado!</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #28a745; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .order-details { background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .items-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            .button { background: #007bff; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 15px 0; }
            .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .process-info { background: #e7f3ff; border: 1px solid #b8daff; color: #004085; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🎉 ¡Pago Confirmado!</h1>
            <p>Tu pedido está siendo preparado para envío</p>
          </div>
          
          <div class="content">
            <h2>¡Excelente noticia, ${data.customerName}!</h2>
            
            <div class="success">
              <h3>✅ Tu pago ha sido procesado exitosamente</h3>
              <p>Hemos confirmado el pago de tu pedido <strong>#${data.orderNumber}</strong> y ya estamos preparando tu envío.</p>
            </div>
            
            <div class="order-details">
              <h3>📋 Resumen del Pedido</h3>
              <p><strong>Número de Orden:</strong> #${data.orderNumber}</p>
              <p><strong>Fecha de Compra:</strong> ${data.orderDate}</p>
              <p><strong>Método de Pago:</strong> ${data.paymentMethod}</p>
              <p><strong>Estado del Pago:</strong> <span style="color: #28a745; font-weight: bold;">✅ ${data.paymentStatus}</span></p>
              <p><strong>Estado del Pedido:</strong> <span style="color: #007bff; font-weight: bold;">📦 ${data.orderStatus}</span></p>
            </div>

            <h3>🛒 Productos Confirmados</h3>
            <table class="items-table">
              <thead>
                <tr style="background: #f0f0f0;">
                  <th style="padding: 10px; text-align: left;">Producto</th>
                  <th style="padding: 10px; text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${items}
                <tr style="background: #f0f0f0; font-weight: bold;">
                  <td style="padding: 12px; text-align: right;">TOTAL PAGADO:</td>
                  <td style="padding: 12px; text-align: right; font-size: 16px;">$${data.totalAmount?.toLocaleString('es-AR')}</td>
                </tr>
              </tbody>
            </table>

            <div class="process-info">
              <h4>📦 ¿Qué sigue ahora?</h4>
              <ul>
                <li><strong>Preparación:</strong> Estamos empaquetando tu pedido con mucho cuidado</li>
                <li><strong>Envío:</strong> Te notificaremos cuando sea despachado con el número de seguimiento</li>
                <li><strong>Entrega:</strong> Recibirás tu pedido en la dirección indicada</li>
              </ul>
            </div>

            <h3>🚚 Información de Envío</h3>
            <p><strong>Dirección de Entrega:</strong><br>${data.shippingAddress}</p>
            <p><strong>Tiempo Estimado:</strong> 3-5 días hábiles</p>

            <div style="text-align: center; margin: 25px 0;">
              <a href="${data.orderStatusUrl}" class="button">🔍 Seguir mi Pedido</a>
            </div>            <h3>📞 Soporte al Cliente</h3>            <p>Para cualquier consulta sobre tu pedido:</p>
            <ul>
              <li>📧 Email: ${data.supportEmail}</li>
              <li>📱 WhatsApp: +54 3564 389170</li>
              <li>🕒 Horario: Lunes a Viernes 8:00-18:00, Sábados 9:00-13:00</li>
            </ul>

            <p><strong>¡Gracias por confiar en nosotros! Pronto recibirás tu pedido.</strong></p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${this.getCompanyName()}. Todos los derechos reservados.</p>
            <p>Este es un mensaje automático, por favor no responder a este email.</p>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Template de respuesta del admin al cliente
   */
  private buildContactReplyTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Respuesta a tu consulta - ${this.getCompanyName()}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .reply-box { background: #e8f4fd; border: 1px solid #bee5eb; color: #0c5460; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .original-message { background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid #6c757d; }
            .admin-info { background: #d1ecf1; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .contact-info { background: #d4edda; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .highlight { color: #007bff; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>📧 Respuesta a tu Consulta</h1>
            <p>${this.getCompanyName()}</p>
          </div>
          
          <div class="content">
            <h2>Hola ${data.firstName} ${data.lastName},</h2>
            
            <p>Hemos recibido tu consulta y queremos responderte personalmente:</p>
            
            <div class="reply-box">
              <h3>📝 Nuestra Respuesta:</h3>
              <p>${data.adminReply.replace(/\n/g, '<br>')}</p>
              
              <div class="admin-info">
                <p><strong>Respondido por:</strong> ${data.adminName}</p>
                <p><strong>Fecha:</strong> ${data.repliedAt}</p>
              </div>
            </div>
            
            <div class="original-message">
              <h4>📋 Tu consulta original (${data.submittedAt}):</h4>
              <p><strong>Tipo de consulta:</strong> ${data.inquiryType}</p>
              <p><strong>Mensaje:</strong> ${data.originalMessage}</p>
            </div>
            
            <div class="contact-info">
              <h3>🔗 ¿Necesitas más información?</h3>
              <p>Si tienes más preguntas o necesitas aclarar algo, no dudes en contactarnos:</p>
              <ul>
                <li><strong>Email:</strong> <a href="mailto:${data.supportEmail}">${data.supportEmail}</a></li>
                <li><strong>WhatsApp:</strong> <a href="https://wa.me/5493564389170">+54 3564 389170</a></li>
                <li><strong>Horarios:</strong> Lunes a Viernes 8:00-18:00, Sábados 9:00-13:00</li>
              </ul>
            </div>
            
            <p>Gracias por tu interés en la energía solar. <span class="highlight">¡Estamos aquí para ayudarte a hacer el cambio hacia un futuro más sostenible!</span></p>
          </div>
            <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${data.companyName}. Todos los derechos reservados.</p>
            <p>Puedes responder directamente a este email para continuar la conversación.</p>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Template de notificación de venta al equipo de ventas
   */
  private buildSalesNotificationTemplate(data: any): string {
    const itemsHtml = data.items.map((item: any) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #ddd;">
          ${item.image ? `<img src="${process.env.FRONTEND_URL || 'https://yourcompany.com'}${item.image}" alt="${item.name}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 5px; margin-right: 10px; vertical-align: middle;">` : ''}
          <strong>${item.name}</strong><br>
          <small>SKU: ${item.sku}</small>
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">$${item.price.toLocaleString('es-AR')}</td>
        <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;"><strong>$${item.total.toLocaleString('es-AR')}</strong></td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Nueva Venta Confirmada - ${this.getCompanyName()}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 700px; margin: 0 auto; }
            .header { background: #28a745; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; }
            .order-info { background: #d1ecf1; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .customer-info { background: #f8d7da; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .products-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .products-table th { background: #e9ecef; padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6; }
            .products-table td { padding: 10px; border-bottom: 1px solid #ddd; }
            .totals { background: #e8f5e8; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .shipping-info { background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .admin-button { background: #007bff; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; margin: 20px 0; font-weight: bold; }
            .highlight { color: #28a745; font-weight: bold; }
            .urgent { background: #f8d7da; color: #721c24; padding: 10px; border-radius: 5px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🎉 ¡Nueva Venta Confirmada!</h1>
            <p>${this.getCompanyName()} - Sistema de Ventas</p>
          </div>
          
          <div class="content">
            <div class="urgent">
              <strong>⚡ ACCIÓN REQUERIDA:</strong> Nueva venta confirmada - Procesar envío y contactar al cliente
            </div>

            <div class="order-info">
              <h2>📋 Información de la Orden</h2>
              <p><strong>Número de Orden:</strong> <span class="highlight">#${data.orderNumber}</span></p>
              <p><strong>ID Interno:</strong> ${data.orderId}</p>
              <p><strong>Fecha:</strong> ${data.orderDate}</p>
              <p><strong>Método de Pago:</strong> ${data.paymentMethod}</p>
              <p><strong>Estado:</strong> <span class="highlight">${data.paymentStatus}</span></p>
            </div>

            <div class="customer-info">
              <h2>👤 Datos del Cliente</h2>
              <p><strong>Nombre:</strong> ${data.customerName}</p>
              <p><strong>Email:</strong> <a href="mailto:${data.customerEmail}">${data.customerEmail}</a></p>
              ${data.customerPhone ? `<p><strong>Teléfono:</strong> <a href="tel:${data.customerPhone}">${data.customerPhone}</a></p>` : ''}
            </div>

            <div class="shipping-info">
              <h2>🚚 Dirección de Envío</h2>
              <p>${data.shippingAddress}</p>
            </div>

            <h2>🛒 Productos Vendidos</h2>
            <table class="products-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th style="text-align: center;">Cantidad</th>
                  <th style="text-align: right;">Precio Unit.</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <div class="totals">
              <h3>💰 Resumen de Venta</h3>
              <table style="width: 100%;">
                <tr>
                  <td><strong>Subtotal:</strong></td>
                  <td style="text-align: right;"><strong>$${data.subtotal.toLocaleString('es-AR')}</strong></td>
                </tr>
                <tr>
                  <td><strong>Envío:</strong></td>
                  <td style="text-align: right;"><strong>$${data.shippingAmount.toLocaleString('es-AR')}</strong></td>
                </tr>
                <tr style="border-top: 2px solid #28a745; font-size: 18px;">
                  <td><strong>TOTAL:</strong></td>
                  <td style="text-align: right;"><strong class="highlight">$${data.total.toLocaleString('es-AR')}</strong></td>
                </tr>
              </table>
            </div>

            <div style="text-align: center;">
              <a href="${data.adminPanelUrl}" class="admin-button">
                🔧 Gestionar en Panel Admin
              </a>
            </div>

            <div style="background: #e8f4f8; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h3>📋 Próximos Pasos:</h3>
              <ul>
                <li><strong>Verificar stock</strong> de todos los productos</li>
                <li><strong>Contactar al cliente</strong> en un plazo máximo de 2 horas</li>
                <li><strong>Coordinar envío</strong> según la dirección proporcionada</li>
                <li><strong>Actualizar estado</strong> de la orden en el panel admin</li>
                <li><strong>Enviar tracking</strong> una vez despachado</li>
              </ul>
            </div>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${data.companyName} - Sistema de Gestión de Ventas</p>
            <p>Este email fue generado automáticamente por el sistema de ventas</p>
          </div>
        </body>
      </html>
    `;
  }
}
