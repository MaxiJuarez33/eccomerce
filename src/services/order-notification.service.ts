import { log } from '../config';

import { getOrderEmailService } from './email';

interface BaseOrderInfo {
  order: any; user: any; items: any[]; shippingAddressText: string;
}

export class OrderNotificationService {
  buildEmailData(ctx: BaseOrderInfo & { type: 'thank_you' | 'payment_confirmed'; totals: { subtotal: number; total: number; shippingAmount: number; shippingThreshold?: number; shippingCost?: number } }) {
    const { order, user, items, shippingAddressText, totals, type } = ctx;
    return {
      orderNumber: order.order_number,
      orderId: order.id,
      customerName: `${user.first_name} ${user.last_name}`.trim(),
      customerEmail: user.email,
      orderDate: new Date(order.created_at).toLocaleString('es-AR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' }),
      totalAmount: totals.total,
      subtotal: totals.subtotal,
      currency: 'ARS',
      items: items.map((item: any) => ({
        name: item.products?.name || 'Producto',
        quantity: item.quantity,
        price: item.products?.price || item.unit_price || item.price_at_time || 0,
        total: item.quantity * (item.products?.price || item.unit_price || item.price_at_time || 0),
        sku: item.products?.sku || `SKU-${item.product_id}`,
        image: item.products?.image_folder ? `/images/${item.products.image_folder}/thumbnail.jpg` : undefined
      })),
      shippingAmount: totals.shippingAmount,
      shippingAddress: shippingAddressText,
      paymentMethod: order.payment_method === 'mercadopago' ? 'MercadoPago' : (order.payment_method || 'MercadoPago'),
      paymentStatus: type === 'payment_confirmed' ? 'confirmed' : 'pending',
      supportEmail: 'ventas@cezetasolar.com',
      companyName: 'Cezeta Solar',
      shippingThreshold: totals.shippingThreshold,
      shippingCost: totals.shippingCost
    };
  }

  async sendThankYou(order: any, user: any, items: any[], shippingAddressText: string, totals: { subtotal: number; total: number; shippingAmount: number; shippingThreshold?: number; shippingCost?: number }) {
    const emailService = getOrderEmailService();
    const data = this.buildEmailData({ order, user, items, shippingAddressText, totals, type: 'thank_you' });
    try {
      const result = await emailService.sendOrderThankYouEmail(user.email, data as any);
      if (result.success) log.email('Thank you email sent', { orderNumber: order.order_number });
      else log.warn('Thank you email failed', { orderNumber: order.order_number, error: result.error });
      return result;
    } catch (error) {
      log.error('Error sending thank you email', { orderNumber: order.order_number, error });
      return { success: false } as any;
    }
  }

  async sendPaymentConfirmed(order: any, user: any, items: any[], shippingAddressText: string) {
    const emailService = getOrderEmailService();
    const totals = { subtotal: order.subtotal, total: order.total_amount, shippingAmount: order.shipping_amount || 0, shippingThreshold: order.shipping_threshold, shippingCost: order.shipping_cost };
    const data = this.buildEmailData({ order, user, items, shippingAddressText, totals, type: 'payment_confirmed' });
    try {
      const result = await emailService.sendOrderPaymentConfirmedEmail(user.email, data as any);
      if (result.success) log.email('Payment confirmation email sent', { orderNumber: order.order_number });
      else log.warn('Payment confirmation email failed', { orderNumber: order.order_number, error: result.error });
      return result;
    } catch (error) {
      log.error('Error sending payment confirmation email', { orderNumber: order.order_number, error });
      return { success: false } as any;
    }
  }

  async sendSalesNotification(order: any, user: any, items: any[], shippingAddressText: string) {
    const emailService = getOrderEmailService();
    const salesNotificationData = {
      orderNumber: order.order_number,
      orderId: order.id,
      orderDate: new Date(order.created_at).toLocaleString('es-AR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' }),
      customerName: `${user.first_name} ${user.last_name}`,
      customerEmail: user.email,
      customerPhone: user.phone || undefined,
      items: items.map((item: any) => ({
        name: item.products?.name || 'Producto',
        quantity: item.quantity,
        price: item.products?.price || item.unit_price || item.price_at_time || 0,
        total: item.quantity * (item.products?.price || item.unit_price || item.price_at_time || 0),
        sku: item.products?.sku || `SKU-${item.product_id}`
      })),
      subtotal: order.subtotal,
      shippingAmount: order.shipping_amount || 0,
      total: order.total_amount,
      shippingAddress: shippingAddressText,
      paymentMethod: order.payment_method === 'mercadopago' ? 'MercadoPago' : (order.payment_method || 'MercadoPago'),
      paymentStatus: 'Confirmado',
      adminPanelUrl: 'https://cezetasolar.com/admin/',
      companyName: 'Cezeta Solar'
    };
    try {
      const result = await emailService.sendSalesNotificationEmail(salesNotificationData as any);
      if (result.success) log.email('Sales notification email sent', { orderNumber: order.order_number });
      else log.warn('Sales notification email failed', { orderNumber: order.order_number, error: result.error });
      return result;
    } catch (error) {
      log.error('Error sending sales notification email', { orderNumber: order.order_number, error });
      return { success: false } as any;
    }
  }
}

export const orderNotificationService = new OrderNotificationService();