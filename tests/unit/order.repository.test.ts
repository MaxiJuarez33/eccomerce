import { orderRepository } from '../../src/repositories';

describe('OrderRepository (unit)', () => {
  test('buildThankYouEmailPayload produces minimal structure', () => {
    const order: any = { id: '1', order_number: 'ORD-1', created_at: new Date().toISOString() };
    const cartItems: any[] = [{ product_id: 'p1', quantity: 2, products: { name: 'Prod', price: 1000 } }];
    const payload = (orderRepository as any).buildThankYouEmailPayload(order, cartItems, {
      subtotal: 2000,
      totalAmount: 2300,
      finalShippingAmount: 300,
      currentShippingThreshold: 5000,
      currentShippingCost: 300,
      payment_method: 'mercadopago'
    });
    expect(payload.orderNumber).toBe('ORD-1');
    expect(payload.items.length).toBe(1);
    expect(payload.shippingAmount).toBe(300);
  });
});
