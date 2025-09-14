import { Response } from 'express';

import { supabase, log } from '../config';
import { AuthenticatedRequest } from '../middleware';
import { createError } from '../middleware/error.middleware';
import { ErrorCode } from '../types/error-codes';
import { orderRepository } from '../repositories';
import { buildPaginatedResponse, buildSingleResponse, OrderBase } from '../types/domain';
import { orderNotificationService } from '../services/order-notification.service';

export const getOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const page = req.query.page ? parseInt(req.query.page as string) : 1;
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const status = req.query.status as string | undefined;
  const { data: orders, total } = await orderRepository.listByUser(String(req.user.id), { page, limit, status });
  const response = buildPaginatedResponse<OrderBase>({ data: orders as unknown as OrderBase[], total, page, limit });
  res.status(200).json(response);
};

export const getOrderById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { id } = req.params;
  const { order, schema } = await orderRepository.findAdaptiveById(String(req.user.id), id);
  if (!order) throw createError.notFound('Order not found');
  log.success('Order fetched successfully', { module: 'order', orderId: id, schema, orderItems: order.order_items?.length || 0 });
  res.status(200).json(buildSingleResponse<OrderBase>(order as unknown as OrderBase));
};

export const createOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { shipping_address_id, billing_address_id, payment_method, shipping_threshold, shipping_cost } = req.body;
  const { data: cartItems, error: cartError } = await supabase
    .from('cart_items')
    .select(`
      *,
      products ( id, name, price, stock_quantity ),
      carts!inner ( user_id )
    `)
    .eq('carts.user_id', req.user.id);
  if (cartError) throw createError.internal(`Error fetching cart: ${cartError.message}`);
  if (!cartItems || cartItems.length === 0) throw createError.badRequest('Cart is empty');

  const creation = await orderRepository.createOrderWithItems(String(req.user.id), {
    cartItems,
    shipping_address_id,
    billing_address_id,
    payment_method,
    shipping_threshold,
    shipping_cost
  });
  const { order, orderNumber, subtotal, totalAmount, finalShippingAmount, currentShippingThreshold, currentShippingCost } = creation as any;

  // Clear cart - get the user's latest cart then delete its items
  const { data: userCart, error: cartFindError } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(1);
  if (!cartFindError && userCart && userCart.length > 0) {
    await supabase.from('cart_items').delete().eq('cart_id', userCart[0].id);
  }

  // Send order thank you email (non-blocking / failure-tolerant)
  try {
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('email, first_name, last_name')
      .eq('id', req.user.id)
      .single();

    let shippingAddressText = 'Dirección no disponible';
    if (shipping_address_id) {
      const { data: shippingAddress, error: addressError } = await supabase
        .from('addresses')
        .select('address_line1, city, state')
        .eq('id', shipping_address_id)
        .single();
      if (!addressError && shippingAddress) {
        shippingAddressText = `${shippingAddress.address_line1}, ${shippingAddress.city}, ${shippingAddress.state}`;
      }
    }

    if (!userError && userData) {
      log.debug('Preparing thank you email', { module: 'order', orderNumber });
      const orderEmailData = orderRepository.buildThankYouEmailPayload(order, cartItems, {
        subtotal,
        totalAmount,
        finalShippingAmount,
        currentShippingThreshold,
        currentShippingCost,
        payment_method
      });
      orderEmailData.customerName = `${userData.first_name} ${userData.last_name}`;
      orderEmailData.customerEmail = userData.email;
      orderEmailData.shippingAddress = shippingAddressText;
      orderNotificationService.sendThankYou(order, userData, cartItems, shippingAddressText, {
        subtotal,
        total: totalAmount,
        shippingAmount: finalShippingAmount,
        shippingThreshold: currentShippingThreshold,
        shippingCost: currentShippingCost
      });
    } else {
      log.warn('Could not get user data for thank you email', { module: 'order', orderNumber, error: userError?.message });
    }
  } catch (emailError) {
    log.warn('Non-critical error preparing thank you email', { module: 'order', orderNumber, error: (emailError as any)?.message });
  }

  res.status(201).json(buildSingleResponse<OrderBase>(order as OrderBase, 'Order created successfully'));
};

export const cancelOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  const { id } = req.params;
  const result = await orderRepository.cancelOrder(String(req.user.id), id);
  if (result.reason === 'NOT_FOUND') throw createError.notFound('Order not found');
  if (result.reason === 'IMMUTABLE_STATUS') throw createError.badRequest('Order cannot be cancelled in its current status');
  res.status(200).json(buildSingleResponse<OrderBase>(result.order as unknown as OrderBase, 'Order cancelled successfully'));
};

// User-facing status updates are not supported; admin endpoints handle status transitions.
