# Payment Controllers

This directory contains controllers related to the payment system, primarily for MercadoPago integration.

## Structure

- **mercadopago.controller.ts**: Main functionalities for creating and managing MercadoPago payments
- **webhook.controller.ts**: Controller for handling MercadoPago webhooks with optimized response handling
- **status.controller.ts**: Manual verification and updating of payment status

## Payment Flow

1. User creates an order
2. `mercadopago.controller.ts` creates a payment preference
3. User pays through MercadoPago
4. MercadoPago sends a webhook to `webhook.controller.ts`
5. Payment status is updated automatically in our database
6. If webhook fails, `status.controller.ts` can be used to manually update status

## Important Notes

- The webhook controller uses an immediate response pattern to prevent 502 errors
- All webhook processing happens asynchronously after returning a 200 response
- Webhook logs are stored in the `logs-webhook/` directory
- The system is designed to be resilient to duplicate webhook calls
- See full documentation in `docs/mercadopago-webhook-solution.md`

## Method Export/Import

Important method exports that are used in routes:

- `createPaymentPreferenceFromOrder`: Creates a MercadoPago payment preference
- `getPaymentStatus`: Gets payment status for an order
- `getUserPayments`: Gets all payments for a user
- `refundPayment`: Handles payment refunds
- `checkAndUpdatePaymentStatus`: Manual status check (in status.controller.ts)
- `handleMercadoPagoWebhook`: Processes MercadoPago webhooks (in webhook.controller.ts)

- El `webhook.controller.ts` está optimizado para responder inmediatamente y procesar en segundo plano
- La configuración adecuada evita errores 502 en los webhooks
- Esta organización modular facilita el mantenimiento y la actualización de la integración
