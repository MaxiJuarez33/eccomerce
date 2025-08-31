import { Response } from 'express';
import { createError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../middleware';
import { supabase, log } from '../config';
import { orderRepository } from '../repositories';
import { ApiResponse, OrderStatus } from '../types';
import { getOrderEmailService, OrderEmailService } from '../services/email';

export const getOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }
  
  try {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const status = req.query.status as string | undefined;
  const { orders, total } = await orderRepository.listByUser(String(req.user.id), { page, limit, status });
    res.status(200).json({
      success: true,
      data: orders,
      meta: { total, page, limit, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    throw error;
  }
};

export const getOrderById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }  const { id } = req.params;
  try {
  const { order, schema } = await orderRepository.findAdaptiveById(String(req.user.id), id);
    if (!order) {
      throw createError.notFound('Order not found');
    }
    log.success('Order fetched successfully', { module: 'order', orderId: id, schema, orderItems: order.order_items?.length || 0 });
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    throw error;
  }
};

export const createOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }  const { 
    shipping_address_id, 
    billing_address_id, 
    payment_method, 
    shipping_threshold, 
    shipping_cost,
    shipping_amount 
  } = req.body;
  try {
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

    // Clear cart - first get the user's cart, then delete items
    const { data: userCart, error: cartFindError } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (!cartFindError && userCart && userCart.length > 0) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('cart_id', userCart[0].id);
    }    // Send order thank you email (non-blocking)
    try {
      // Get user details for email
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('email, first_name, last_name')
        .eq('id', req.user.id)
        .single();

      // Get shipping address for email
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
      }      if (!userError && userData) {
  log.debug('Preparing thank you email', { module: 'order', orderNumber });
        // Prepare order data for email
        const orderEmailData = {
          orderNumber: orderNumber,
          orderId: order.id,
          customerName: `${userData.first_name} ${userData.last_name}`,
          customerEmail: userData.email,
          orderDate: new Date(order.created_at).toLocaleString('es-AR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Argentina/Buenos_Aires'
          }),
          totalAmount: totalAmount,
          subtotal: subtotal,
          currency: 'ARS',          items: cartItems.map(item => ({
            name: item.products.name,
            quantity: item.quantity,
            price: item.products.price,
            total: item.quantity * item.products.price,
            sku: item.products.sku || `SKU-${item.product_id}`,
            image: item.products.image_folder ? `/images/${item.products.image_folder}/thumbnail.jpg` : undefined
          })),
          shippingAmount: finalShippingAmount,
          shippingAddress: shippingAddressText,
          paymentMethod: payment_method === 'mercadopago' ? 'MercadoPago' : (payment_method || 'MercadoPago'),
          paymentStatus: 'pending',
          supportEmail: 'ventas@cezetasolar.com',
          companyName: 'Cezeta Solar',
          shippingThreshold: currentShippingThreshold,
          shippingCost: currentShippingCost
        };

        // Send email asynchronously (don't wait for it)
        const emailService = getOrderEmailService();
        emailService.sendOrderThankYouEmail(userData.email, orderEmailData)
          .then(result => {
            if (result.success) {
              log.success('Thank you email sent', { module: 'order', orderNumber });
            } else {
              log.warn('Thank you email failed', { module: 'order', orderNumber, error: result.error });
            }
          })
          .catch(error => {
            log.error('Error sending thank you email', { module: 'order', orderNumber, error });
          });
      } else {
  log.warn('Could not get user data for thank you email', { module: 'order', orderNumber, error: userError?.message });
      }
    } catch (emailError) {
      // Email errors should not affect order creation
  log.warn('Non-critical error preparing thank you email', { module: 'order', orderNumber, error: (emailError as any)?.message });
    }

    const response: ApiResponse = {
      success: true,
      data: order,
      message: 'Order created successfully'
    };

    res.status(201).json(response);
  } catch (error) {
    throw error;
  }
};

export const cancelOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }

  const { id } = req.params;

  try {
    const { data: order, error } = await supabase
      .from('orders')
      .update({ status: OrderStatus.CANCELLED })
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) {
      throw createError.internal(`Error cancelling order: ${error.message}`);
    }

    if (!order) {
      throw createError.notFound('Order not found or cannot be cancelled');
    }

    const response: ApiResponse = {
      success: true,
      data: order,
      message: 'Order cancelled successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    throw error;
  }
};

export const updateOrderStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  // This is typically an admin function, simplified for now
  throw createError.internal('Update order status not implemented for users', 'NOT_IMPLEMENTED');
};
