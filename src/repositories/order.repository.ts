import { supabase, log } from '../config';
import { OrderStatus } from '../types';
import { DbOrderRow, DbOrderItemRow, DbPaymentRow, DbAddressRow, PaginatedResult } from '../types/db-domain';

export class OrderRepository {
  async listByUser(userId: string, options: { page?: number; limit?: number; status?: string }): Promise<PaginatedResult<DbOrderRow>> {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('orders')
      .select(`
        *,
        shipping_address:addresses!shipping_address_id(
          address_line1, city, state
        ),
        billing_address:addresses!billing_address_id(
          address_line1, city, state
        )
      `)
      .eq('user_id', userId);

    if (options.status) {
      query = query.eq('status', options.status);
    }

    const { data, error } = await query
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Error fetching orders: ${error.message}`);
    }

    const { count: totalCount, error: countError } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (countError) {
      log.warn('Could not get orders total count', { error: countError, module: 'order', userId });
    }

    return { data: (data || []) as unknown as DbOrderRow[], total: totalCount || 0, page, limit };
  }

  async findAdaptiveById(userId: string, id: string) {
    const queryAttempts = [
      {
        name: 'Query 1: unit_price schema completo',
        select: `
          *,
          order_items (
            id,
            product_id,
            quantity,
            unit_price,
            products (
              id,
              name,
              price,
              image_folder
            )
          ),
          payments (
            id,
            payment_method,
            amount,
            status,
            payment_id,
            created_at
          ),
          shipping_address:addresses!shipping_address_id(*),
          billing_address:addresses!billing_address_id(*)
        `
      },
      {
        name: 'Query 2: price_at_time schema',
        select: `
          *,
          order_items (
            id,
            product_id,
            quantity,
            price_at_time,
            products (
              id,
              name,
              image_folder
            )
          ),
          payments (
            id,
            payment_method,
            amount,
            status,
            payment_id,
            created_at
          ),
            shipping_address:addresses!shipping_address_id(*),
            billing_address:addresses!billing_address_id(*)
        `
      },
      {
        name: 'Query 3: básico sin imágenes',
        select: `
          *,
          order_items (
            id,
            product_id,
            quantity,
            unit_price,
            products (
              id,
              name
            )
          ),
          payments (
            id,
            payment_method,
            amount,
            status,
            payment_id,
            created_at
          ),
          shipping_address:addresses!shipping_address_id(*),
          billing_address:addresses!billing_address_id(*)
        `
      },
      {
        name: 'Query 4: INCLUIR order_items - simple',
        select: `
          *,
          order_items (*),
          shipping_address:addresses!shipping_address_id(*),
          billing_address:addresses!billing_address_id(*)
        `
      }
    ];

  type AdaptiveOrder = DbOrderRow & { order_items?: Array<DbOrderItemRow & { products?: { id: number; name: string; price?: string | null; image_folder?: string | null } }>; payments?: DbPaymentRow[]; shipping_address?: Partial<DbAddressRow>; billing_address?: Partial<DbAddressRow> };
  let order: AdaptiveOrder | null = null;
    let successfulQuery: string | null = null;

    for (const attempt of queryAttempts) {
      try {
        log.debug('Attempt order query schema', { module: 'order', attempt: attempt.name, orderId: id });
        const { data, error } = await supabase
          .from('orders')
          .select(attempt.select)
          .eq('id', id)
          .eq('user_id', userId)
          .single();
          if (!error && data) {
          log.debug('Order query schema succeeded', { module: 'order', attempt: attempt.name, orderId: id });
            order = data as unknown as AdaptiveOrder;
          successfulQuery = attempt.name;
          break;
        } else if (error) {
          log.debug('Order query schema failed', { module: 'order', attempt: attempt.name, orderId: id, error: error.message });
        } else {
          log.debug('Order query schema no order found', { module: 'order', attempt: attempt.name, orderId: id });
        }
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error('Unknown error in order query attempt');
        log.error('Unexpected error in order query attempt', { module: 'order', attempt: attempt.name, orderId: id, error: e.message });
      }
    }

    if (!order) {
      log.warn('All order query attempts with order_items failed, trying basic fallback', { module: 'order', orderId: id });
      try {
        const { data: basicOrder, error: basicError } = await supabase
          .from('orders')
          .select(`
            *,
            shipping_address:addresses!shipping_address_id(*),
            billing_address:addresses!billing_address_id(*)
          `)
          .eq('id', id)
          .eq('user_id', userId)
          .single();
        if (!basicError && basicOrder) {
          log.debug('Basic order query succeeded without order_items', { module: 'order', orderId: id });
          order = basicOrder;
          successfulQuery = 'Query básico (fallback)';
          const { data: orderItems, error: itemsError } = await supabase
            .from('order_items')
            .select(`
              *,
              products (id, name, price, image_folder)
            `)
            .eq('order_id', id);
            if (!itemsError && orderItems && order) {
            log.debug('Fetched order_items separately', { module: 'order', orderId: id, items: orderItems.length });
              order.order_items = orderItems as unknown as AdaptiveOrder['order_items'];
            } else if (order) {
            log.warn('Unable to fetch order_items separately', { module: 'order', orderId: id, error: itemsError?.message });
            order.order_items = [];
          }
        } else {
          log.debug('Basic order query failed', { module: 'order', orderId: id, error: basicError?.message });
        }
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error('Unknown error in basic order query');
        log.error('Unexpected error in basic order query', { module: 'order', orderId: id, error: e.message });
      }
    }

    return { order, schema: successfulQuery };
  }

  async createOrderWithItems(userId: string, params: {
    cartItems: Array<{ product_id: number; quantity: number; products: { price: number; name: string; sku?: string; image_folder?: string } }>;
    shipping_address_id?: string;
    billing_address_id?: string;
    payment_method?: string;
    shipping_threshold?: number;
    shipping_cost?: number;
  }) {
    const { cartItems, shipping_address_id, billing_address_id, payment_method, shipping_threshold, shipping_cost } = params;

  const subtotal = cartItems.reduce((sum, item) => sum + (item.quantity * item.products.price), 0);
    const currentShippingThreshold = shipping_threshold || 50000;
    const currentShippingCost = shipping_cost || 13000;
    const finalShippingAmount = subtotal < currentShippingThreshold ? currentShippingCost : 0;
    const totalAmount = subtotal + finalShippingAmount;
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    log.success('Order created', { module: 'order', orderNumber, subtotal, shippingAmount: finalShippingAmount, totalAmount });

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        order_number: orderNumber,
        subtotal,
        total_amount: totalAmount,
        status: OrderStatus.PENDING,
        shipping_address_id,
        billing_address_id,
        payment_method,
        shipping_threshold: currentShippingThreshold,
        shipping_cost: currentShippingCost,
        shipping_amount: finalShippingAmount
      })
      .select()
      .single();
    if (orderError) {
      throw new Error(`Error creating order: ${orderError.message}`);
    }

  let itemsError: Error | null = null;
    let successfulSchema: string | null = null;
    log.debug('Creating order items with adaptive schema detection', { module: 'order', orderNumber });

    const schemaAttempts = [
      {
        name: 'Schema 1: unit_price + quantity',
  fields: (item: { product_id: number; quantity: number; products: { price: number } }) => ({
          order_id: order.id,
          product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.products.price
        })
      },
      {
        name: 'Schema 2: Completo con unit_price',
  fields: (item: { product_id: number; quantity: number; products: { price: number; name: string; sku?: string } }) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.products.price,
          total_price: item.quantity * item.products.price,
          product_name: item.products.name,
          product_sku: item.products.sku || `SKU-${item.product_id}`
        })
      },
      {
        name: 'Schema 3: price_at_time variant',
  fields: (item: { product_id: number; quantity: number; products: { price: number } }) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price_at_time: item.products.price
        })
      },
      {
        name: 'Schema 4: Completo con price_at_time',
  fields: (item: { product_id: number; quantity: number; products: { price: number; name: string; sku?: string } }) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price_at_time: item.products.price,
          unit_price: item.products.price,
          total_price: item.quantity * item.products.price,
          product_name: item.products.name,
          product_sku: item.products.sku || `SKU-${item.product_id}`
        })
      },
      {
        name: 'Schema 5: Solo campos básicos',
  fields: (item: { product_id: number; quantity: number }) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity
        })
      }
    ];

    for (const schema of schemaAttempts) {
      try {
        log.debug('Attempt order items schema', { module: 'order', orderNumber, schema: schema.name });
        const orderItems = cartItems.map(schema.fields);
        const { error: attemptError } = await supabase.from('order_items').insert(orderItems);
        if (!attemptError) {
          log.debug('Order items schema succeeded', { module: 'order', orderNumber, schema: schema.name });
          successfulSchema = schema.name;
          break;
        } else {
          log.debug('Order items schema failed', { module: 'order', orderNumber, schema: schema.name, error: attemptError.message });
          itemsError = attemptError;
        }
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error('Unknown error in order items schema');
        log.error('Unexpected error in order items schema', { module: 'order', orderNumber, schema: schema.name, error: e.message });
        itemsError = e;
      }
    }

    if (!successfulSchema) {
      log.error('All order items schemas failed', { module: 'order', orderNumber, error: itemsError?.message });
      throw new Error(`Error creating order items: ${itemsError?.message || 'Unknown schema error'}`);
    }

    log.success('Order items created', { module: 'order', orderNumber, schema: successfulSchema });

    return { order, orderNumber, subtotal, totalAmount, finalShippingAmount, currentShippingThreshold, currentShippingCost };
  }

  buildThankYouEmailPayload(order: DbOrderRow & { order_number: string; created_at: string; id: number }, cartItems: Array<{ products: { name: string; price: number; sku?: string; image_folder?: string }; quantity: number; product_id: number }>, ctx: { subtotal: number; totalAmount: number; finalShippingAmount: number; currentShippingThreshold: number; currentShippingCost: number; payment_method?: string; }) {
    return {
      orderNumber: order.order_number,
      orderId: order.id,
      customerName: 'Cliente', // nombre real se añadirá donde se invoque
      customerEmail: '',
      orderDate: new Date(order.created_at).toLocaleString('es-AR', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires'
      }),
      totalAmount: ctx.totalAmount,
      subtotal: ctx.subtotal,
      currency: 'ARS',
      items: cartItems.map(item => ({
        name: item.products.name,
        quantity: item.quantity,
        price: item.products.price,
        total: item.quantity * item.products.price,
        sku: item.products.sku || `SKU-${item.product_id}`,
        image: item.products.image_folder ? `/images/${item.products.image_folder}/thumbnail.jpg` : undefined
      })),
      shippingAmount: ctx.finalShippingAmount,
      shippingAddress: '',
      paymentMethod: ctx.payment_method === 'mercadopago' ? 'MercadoPago' : (ctx.payment_method || 'MercadoPago'),
      paymentStatus: 'pending',
      supportEmail: 'ventas@cezetasolar.com',
      companyName: 'Cezeta Solar',
      shippingThreshold: ctx.currentShippingThreshold,
      shippingCost: ctx.currentShippingCost
    };
  }


  async cancelOrder(userId: string, orderId: string): Promise<{ order: DbOrderRow | null; reason: 'NOT_FOUND' | 'IMMUTABLE_STATUS' | null }> {
    // Fetch order to validate ownership and status
    const { data: existing, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .eq('user_id', userId)
      .single();
    if (fetchError) {
      throw new Error(`Error fetching order: ${fetchError.message}`);
    }
    if (!existing) {
      return { order: null, reason: 'NOT_FOUND' as const };
    }
    if ([OrderStatus.CANCELLED, OrderStatus.SHIPPED, OrderStatus.DELIVERED].includes(existing.status)) {
      return { order: null, reason: 'IMMUTABLE_STATUS' as const };
    }
    const { data: updated, error: updateError } = await supabase
      .from('orders')
      .update({ status: OrderStatus.CANCELLED })
      .eq('id', orderId)
      .eq('user_id', userId)
      .select()
      .single();
    if (updateError) {
      throw new Error(`Error cancelling order: ${updateError.message}`);
    }
    log.success('Order cancelled', { module: 'order', orderId });
  return { order: updated, reason: null };
  }
}

export const orderRepository = new OrderRepository();
