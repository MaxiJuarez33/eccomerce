// Interfaz base para servicios de email (inyección de dependencias)
export interface IEmailService {
  /**
   * Envía un email simple
   */
  sendEmail(params: SendEmailParams): Promise<EmailResult>;

  /**
   * Envía email usando template predefinido
   */
  sendTemplatedEmail(params: SendTemplatedEmailParams): Promise<EmailResult>;

  /**
   * Valida configuración del servicio
   */
  validateConfig(): Promise<boolean>;

  /**
   * Obtiene información del proveedor
   */
  getProviderInfo(): ProviderInfo;
}

// Parámetros para envío de email simple
export interface SendEmailParams {
  to: string | string[];
  from?: string;
  subject: string;
  text?: string;
  html?: string;
  cc?: string[];
  bcc?: string[];
  attachments?: Attachment[];
}

// Parámetros para envío con template
export interface SendTemplatedEmailParams {
  to: string | string[];
  from?: string;
  templateId: string;
  templateData: Record<string, any>;
  cc?: string[];
  bcc?: string[];
}

// Resultado del envío
export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  provider: string;
  timestamp: Date;
}

// Información del proveedor
export interface ProviderInfo {
  name: string;
  version: string;
  features: string[];
  isConfigured: boolean;
}

// Adjuntos
export interface Attachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
  encoding?: string;
}

// Tipos de templates predefinidos
export enum EmailTemplate {
  ORDER_CANCELLED = 'order-cancelled',
  ORDER_CONFIRMED = 'order-confirmed',  ORDER_THANK_YOU = 'order-thank-you',
  ORDER_PAYMENT_CONFIRMED = 'order-payment-confirmed',
  ORDER_SHIPPED = 'order-shipped',
  ORDER_DELIVERED = 'order-delivered',
  PASSWORD_RESET = 'password-reset',
  WELCOME = 'welcome',
  INVOICE = 'invoice',  CONTACT_NOTIFICATION = 'contact-notification',
  CONTACT_CONFIRMATION = 'contact-confirmation',
  CONTACT_REPLY = 'contact-reply',
  SALES_NOTIFICATION = 'sales-notification'
}

// Configuración base del servicio
export interface EmailServiceConfig {
  provider: 'resend' | 'sendgrid' | 'ses' | 'nodemailer';
  apiKey?: string;
  fromEmail: string;
  fromName: string;
  replyTo?: string;
  environment: 'development' | 'production' | 'test';
  enableLogging: boolean;
}

// Tipos específicos para templates de órdenes
export interface OrderEmailData {
  orderNumber: string;
  orderId: string | number;
  customerName: string;
  customerEmail: string;
  orderDate: string;
  totalAmount: number;
  subtotal?: number;
  currency: string;
  items: OrderItem[];
  shippingAddress?: string;
  billingAddress?: string;
  shippingAmount?: number;
  discount?: number;
  discountCode?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  cancellationReason?: string;
  customerMessage?: string;
  supportEmail: string;
  companyName: string;
  companyLogo?: string;
  shippingThreshold?: number;
  shippingCost?: number;
  orderStatusUrl?: string;
}

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  total?: number;
  sku?: string;
  image?: string;
}

// Tipos específicos para templates de contacto
export interface ContactEmailData {
  messageId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  inquiryType: string;
  message: string;
  submittedAt: string;
  adminPanelUrl?: string;
}

// Tipos para respuesta de admin a contacto
export interface ContactReplyEmailData {
  messageId: string;
  firstName: string;
  lastName: string;
  email: string;
  originalMessage: string;
  adminReply: string;
  adminName: string;
  adminEmail: string;
  inquiryType: string;
  submittedAt: string;
  repliedAt: string;
  companyName: string;
  supportEmail: string;  companyLogo?: string;
}

// Tipos para notificación de venta al equipo de ventas
export interface SalesNotificationEmailData {
  orderNumber: string;
  orderId: string | number;
  orderDate: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
    sku: string;
    image?: string;
  }>;
  subtotal: number;
  shippingAmount: number;
  total: number;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  adminPanelUrl: string;
  companyName: string;
}

// Excepciones personalizadas
export class EmailServiceError extends Error {
  constructor(
    message: string,
    public provider: string,
    public code?: string,
    public originalError?: any
  ) {
    super(message);
    this.name = 'EmailServiceError';
  }
}

export class EmailConfigurationError extends EmailServiceError {
  constructor(message: string, provider: string) {
    super(message, provider, 'CONFIG_ERROR');
    this.name = 'EmailConfigurationError';
  }
}

export class EmailDeliveryError extends EmailServiceError {
  constructor(message: string, provider: string, originalError?: any) {
    super(message, provider, 'DELIVERY_ERROR', originalError);
    this.name = 'EmailDeliveryError';
  }
}
