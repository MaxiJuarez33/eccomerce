import { Response } from 'express';
import { createError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { supabase } from '../config/supabase';
import { ApiResponse, OrderStatus } from '../types';
import { getOrderEmailService, OrderEmailService } from '../services/email';

export const getOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }
  
  try {
    // Handle query parameters safely
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const status = req.query.status as string;
    
    const offset = (page - 1) * limit;

    let query = supabase
      .from('orders')
      .select(`
        *,
        shipping_address:addresses!shipping_address_id(
          address_line1,
          city,
          state
        ),
        billing_address:addresses!billing_address_id(
          address_line1,
          city,
          state
        )
      `)
      .eq('user_id', req.user.id);

    // Add status filter if provided
    if (status) {
      query = query.eq('status', status);
    }

    // Add pagination
    const { data: orders, error } = await query
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw createError.internal(`Database error: ${error.message}`);
    }

    // Get total count for pagination
    const { count: totalCount, error: countError } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', req.user.id);

    if (countError) {
      console.warn('⚠️ Could not get total count:', countError);
    }

    const response: ApiResponse = {
      success: true,
      data: orders || [],
      meta: {
        total: totalCount || 0,
        page: page,
        limit: limit,
        pages: Math.ceil((totalCount || 0) / limit)
      }
    };

    res.status(200).json(response);
  } catch (error) {
    throw error;
  }
};

export const getOrderById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', 'AUTH_REQUIRED');
  }  const { id } = req.params;
  try {
    console.log(`🔍 Consultando orden ${id} con detección automática de esquema...`);
    
    // Lista de esquemas de consulta ordenados por probabilidad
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

    let order: any = null;
    let successfulQuery: string | null = null;

    // Intentar cada esquema de consulta hasta que uno funcione
    for (const queryAttempt of queryAttempts) {
      try {
        console.log(`📋 Probando ${queryAttempt.name}...`);
        
        const { data: orderData, error: queryError } = await supabase
          .from('orders')
          .select(queryAttempt.select)
          .eq('id', id)
          .eq('user_id', req.user.id)
          .single();

        if (!queryError && orderData) {
          console.log(`✅ ${queryAttempt.name} funcionó!`);
          order = orderData;
          successfulQuery = queryAttempt.name;
          break;
        } else if (queryError) {
          console.log(`❌ ${queryAttempt.name} falló:`, queryError.message);
        } else {
          console.log(`❌ ${queryAttempt.name} - No se encontró la orden`);
        }
      } catch (error: any) {
        console.log(`💥 Error inesperado con ${queryAttempt.name}:`, error.message);
      }
    }

    // Si todos los queries con order_items fallan, hacer query básico
    if (!order) {
      console.log('🔄 Todos los queries con order_items fallaron, intentando query básico...');
      try {
        const { data: basicOrder, error: basicError } = await supabase
          .from('orders')
          .select(`
            *,
            shipping_address:addresses!shipping_address_id(*),
            billing_address:addresses!billing_address_id(*)
          `)
          .eq('id', id)
          .eq('user_id', req.user.id)
          .single();

        if (!basicError && basicOrder) {
          console.log('✅ Query básico funcionó - Orden encontrada SIN order_items');
          order = basicOrder;
          successfulQuery = 'Query básico (fallback)';
          
          // Intentar obtener order_items por separado
          const { data: orderItems, error: itemsError } = await supabase
            .from('order_items')
            .select(`
              *,
              products (id, name, price, image_folder)
            `)
            .eq('order_id', id);
            
          if (!itemsError && orderItems) {
            console.log(`✅ Order_items obtenidos por separado: ${orderItems.length} items`);
            order.order_items = orderItems;
          } else {
            console.log('⚠️ No se pudieron obtener order_items por separado:', itemsError?.message);
            order.order_items = [];
          }
        } else {
          console.log('❌ Query básico también falló:', basicError?.message);
        }
      } catch (error: any) {
        console.log('💥 Error en query básico:', error.message);
      }
    }

    if (!order) {
      throw createError.notFound('Order not found');
    }

    console.log(`🎉 Orden consultada exitosamente usando: ${successfulQuery}`);
    console.log(`📦 Order_items incluidos: ${order.order_items?.length || 0}`);

    const response: ApiResponse = {
      success: true,
      data: order
    };

    res.status(200).json(response);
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
    // Get cart items with proper relations
    const { data: cartItems, error: cartError } = await supabase
      .from('cart_items')
      .select(`
        *,
        products (
          id,
          name,
          price,
          stock_quantity
        ),
        carts!inner (
          user_id
        )
      `)
      .eq('carts.user_id', req.user.id);

    if (cartError) {
      throw createError.internal(`Error fetching cart: ${cartError.message}`);
    }

    if (!cartItems || cartItems.length === 0) {
      throw createError.badRequest('Cart is empty');
    }    // Calculate subtotal (products only)
    const subtotal = cartItems.reduce((sum: number, item: any) => 
      sum + (item.quantity * item.products.price), 0
    );    // Get shipping threshold from request or use default (50000 ARS)
    const currentShippingThreshold = shipping_threshold || 50000;    // Get shipping cost (optional - for future shipping provider integration)
    const currentShippingCost = shipping_cost || 13000;

    // Calculate final shipping amount based on threshold logic
    let finalShippingAmount = 0;
    if (subtotal < currentShippingThreshold) {
      // If subtotal is below threshold, charge the shipping cost
      finalShippingAmount = currentShippingCost;
    }
    // If subtotal >= threshold, shipping is free (finalShippingAmount = 0)

    // Calculate total amount (subtotal + shipping amount)
    const totalAmount = subtotal + finalShippingAmount;

    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    console.log(`� Order created: #${orderNumber}, subtotal=${subtotal}, shipping=${finalShippingAmount}, total=${totalAmount}`);

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: req.user.id,
        order_number: orderNumber,
        subtotal: subtotal,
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
      throw createError.internal(`Error creating order: ${orderError.message}`);
    }    // Create order items with progressive field testing
    let itemsError: any = null;
    let successfulSchema: string | null = null;
    
    console.log('🔄 Intentando crear order items con detección automática de esquema...');
    
    // Lista de esquemas ordenados por probabilidad de éxito
    const schemaAttempts = [
      {
        name: 'Schema 1: unit_price + quantity',
        fields: (item: any) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.products.price
        })
      },
      {
        name: 'Schema 2: Completo con unit_price',
        fields: (item: any) => ({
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
        fields: (item: any) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price_at_time: item.products.price
        })
      },
      {
        name: 'Schema 4: Completo con price_at_time',
        fields: (item: any) => ({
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
        fields: (item: any) => ({
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity
        })
      }
    ];

    // Intentar cada esquema hasta que uno funcione
    for (const schema of schemaAttempts) {
      try {
        console.log(`📋 Probando ${schema.name}...`);
        
        const orderItems = cartItems.map(schema.fields);
        
        const { error: attemptError } = await supabase
          .from('order_items')
          .insert(orderItems);

        if (!attemptError) {
          console.log(`✅ ${schema.name} funcionó!`);
          successfulSchema = schema.name;
          break;
        } else {
          console.log(`❌ ${schema.name} falló:`, attemptError.message);
          itemsError = attemptError;
        }
      } catch (error: any) {
        console.log(`💥 Error inesperado con ${schema.name}:`, error.message);
        itemsError = error;
      }
    }

    if (!successfulSchema) {
      console.error('❌ Todos los esquemas fallaron. Último error:', itemsError?.message);
      throw createError.internal(`Error creating order items: ${itemsError?.message || 'Unknown schema error'}`);
    }    console.log(`🎉 Order items creados exitosamente usando: ${successfulSchema}`);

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
        console.log(`📧 Preparing thank you email for order ${orderNumber}`);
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
              console.log(`✅ Thank you email sent for order ${orderNumber}`);
            } else {
              console.warn(`⚠️ Thank you email failed for order ${orderNumber}: ${result.error}`);
            }
          })
          .catch(error => {
            console.error(`❌ Error sending thank you email for order ${orderNumber}:`, error);
          });
      } else {
        console.warn(`⚠️ Could not get user data for thank you email: ${userError?.message}`);
      }
    } catch (emailError) {
      // Email errors should not affect order creation
      console.error(`❌ Non-critical error preparing thank you email:`, emailError);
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
