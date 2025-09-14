# 💳 Payment Dependency Injection System

## 📋 Overview

The Payment Dependency Injection system provides a **provider-agnostic** payment processing layer that allows you to switch between different payment providers (MercadoPago, Stripe, PayPal, etc.) without changing your business logic.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Payment Service Layer                    │
├─────────────────────────────────────────────────────────────┤
│                  Payment Factory                           │
├─────────────────────────────────────────────────────────────┤
│  MercadoPago  │    Stripe     │   PayPal    │    Mock      │
│   Provider    │   Provider    │  Provider   │  Provider    │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### 1. Environment Configuration

```bash
# .env
PAYMENT_PROVIDER=mercadopago
PAYMENT_CURRENCY=ARS
MERCADOPAGO_ACCESS_TOKEN=TEST-your-token
MERCADOPAGO_PUBLIC_KEY=TEST-your-key
```

### 2. Basic Usage

```typescript
import { paymentService } from "./services/payment.service";

// Initialize payment service
await paymentService.initialize();

// Create payment from order
const payment = await paymentService.createPaymentFromOrder(order);

// Verify payment status
const verification = await paymentService.verifyPayment(paymentId);

// Process refund
const refund = await paymentService.refundPayment({
  payment_id: paymentId,
  amount: 100.0,
  reason: "requested_by_customer"
});
```

## 🔧 Supported Providers

### ✅ MercadoPago (Fully Implemented)

- ✅ Payment intents
- ✅ Payment verification
- ✅ Webhook processing
- ⏳ Refunds (planned)
- ✅ Health checks

**Configuration:**

```bash
PAYMENT_PROVIDER=mercadopago
MERCADOPAGO_ACCESS_TOKEN=your-token
MERCADOPAGO_PUBLIC_KEY=your-key
```

### 🧪 Mock Provider (For Testing)

- ✅ Simulated payments
- ✅ Configurable success/failure rates
- ✅ Payment status progression
- ✅ Refund simulation
- ✅ Development friendly

**Configuration:**

```bash
PAYMENT_PROVIDER=mock
MOCK_PAYMENT_ALWAYS_SUCCEED=true
MOCK_PAYMENT_DELAY=1000
```

### ⏳ Stripe (Base Implementation)

- 📋 Interface ready
- 🔨 Implementation pending
- 📦 SDK installation needed

**Installation:**

```bash
npm install stripe @types/stripe
```

**Configuration:**

```bash
PAYMENT_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### ⏳ PayPal (Base Implementation)

- 📋 Interface ready
- 🔨 Implementation pending
- 📦 SDK installation needed

**Installation:**

```bash
npm install @paypal/checkout-server-sdk
```

**Configuration:**

```bash
PAYMENT_PROVIDER=paypal
PAYPAL_CLIENT_ID=your-client-id
PAYPAL_CLIENT_SECRET=your-client-secret
PAYPAL_ENVIRONMENT=sandbox
```

## 🛠️ API Reference

### PaymentService

#### `initialize(config?: PaymentConfig)`

Initialize the payment service with a provider.

```typescript
await paymentService.initialize();
// or with custom config
await paymentService.initialize(customConfig);
```

#### `createPaymentFromOrder(order: any)`

Create a payment intent from order data.

```typescript
const payment = await paymentService.createPaymentFromOrder({
  id: 123,
  items: [{ product_id: "prod_1", quantity: 1, unit_price: 100 }],
  total_amount: 100,
  user_email: "customer@example.com"
});
```

#### `verifyPayment(paymentId: string)`

Verify payment status with the provider.

```typescript
const verification = await paymentService.verifyPayment("payment_123");
console.log(verification.data?.status); // 'approved', 'pending', 'rejected'
```

#### `refundPayment(request: RefundRequest)`

Process a refund.

```typescript
const refund = await paymentService.refundPayment({
  payment_id: "payment_123",
  amount: 50.0, // partial refund
  reason: "requested_by_customer"
});
```

#### `switchProvider(provider: PaymentProvider)`

Switch to a different payment provider.

```typescript
await paymentService.switchProvider("stripe");
```

### PaymentFactory

#### `createProvider(config: PaymentConfig)`

Create a payment provider instance.

```typescript
const provider = await PaymentFactory.createProvider({
  provider: "mercadopago",
  mercadopagoAccessToken: "your-token"
});
```

#### `getPaymentConfig()`

Get configuration from environment variables.

```typescript
const config = PaymentFactory.getPaymentConfig();
```

#### `validateConfig(config: PaymentConfig)`

Validate provider configuration.

```typescript
const validation = PaymentFactory.validateConfig(config);
if (!validation.valid) {
  console.log("Errors:", validation.errors);
}
```

## 🔌 Controller Integration

### New Abstraction Controller

```typescript
// src/controllers/payment/payment-abstraction.controller.ts
import { paymentService } from "../../services/payment.service";

export const createPaymentIntent = async (req, res) => {
  await paymentService.initialize();
  const payment = await paymentService.createPaymentFromOrder(order);
  res.json({ success: true, data: payment.data });
};
```

### Migration from Existing Controller

**Before (Direct MercadoPago):**

```typescript
import { createPaymentPreference } from "../../config/mercadopago";

const preference = await createPaymentPreference(items, metadata);
```

**After (Provider Agnostic):**

```typescript
import { paymentService } from "../../services/payment.service";

await paymentService.initialize();
const payment = await paymentService.createPaymentFromOrder(order);
```

## 🧪 Testing

### Using Mock Provider

```typescript
// Set environment for testing
process.env.PAYMENT_PROVIDER = "mock";
process.env.MOCK_PAYMENT_ALWAYS_SUCCEED = "true";

// Initialize with mock
await paymentService.initialize();

// Create test payment
const payment = await paymentService.createTestPayment(100);
// Mock will simulate approval after delay
```

### Unit Testing

```typescript
// Mock the payment service
jest.mock("./services/payment.service");

const mockPaymentService = paymentService as jest.Mocked<typeof paymentService>;
mockPaymentService.createPaymentFromOrder.mockResolvedValue({
  success: true,
  data: { id: "mock_payment", init_point: "https://mock.com" }
});
```

## 🌐 Webhook Handling

### Provider-Agnostic Webhook

```typescript
// POST /api/payments/webhook
export const handlePaymentWebhook = async (req, res) => {
  await paymentService.initialize();

  // Works with any provider
  const result = await paymentService.processWebhook(req.body, signature);

  res.json({ processed: result.processed });
};
```

### Provider-Specific Webhooks

Each provider can have its own webhook endpoint while still using the abstraction:

```
/api/payments/webhook           # Generic webhook
/api/payments/webhook/mercadopago  # MercadoPago specific
/api/payments/webhook/stripe       # Stripe specific
/api/payments/webhook/paypal       # PayPal specific
```

## 📊 Provider Comparison

| Feature         | MercadoPago | Stripe | PayPal | Mock |
| --------------- | ----------- | ------ | ------ | ---- |
| Payment Intents | ✅          | ⏳     | ⏳     | ✅   |
| Verification    | ✅          | ⏳     | ⏳     | ✅   |
| Refunds         | ⏳          | ⏳     | ⏳     | ✅   |
| Webhooks        | ✅          | ⏳     | ⏳     | ✅   |
| Health Checks   | ✅          | ⏳     | ⏳     | ✅   |
| Multi-currency  | ✅          | ⏳     | ⏳     | ✅   |

## 🔄 Migration Guide

### From Direct MercadoPago Integration

1. **Keep existing controller** for backward compatibility
2. **Add new abstraction controller** for new features
3. **Gradually migrate** endpoints to use abstraction
4. **Update frontend** to use new endpoints

### Example Migration Steps

```typescript
// Step 1: Keep existing
app.post("/api/payments/create-payment-intent", oldMercadoPagoController);

// Step 2: Add new
app.post("/api/payments/v2/create-intent", newAbstractionController);

// Step 3: Eventually replace
app.post("/api/payments/create-payment-intent", newAbstractionController);
```

## 💡 Benefits

### 🔄 **Provider Independence**

Switch payment providers without code changes - just environment variables.

### 🧪 **Easy Testing**

Use Mock provider for development and testing without real payments.

### 🌍 **International Expansion**

Add Stripe for international markets while keeping MercadoPago for LATAM.

### 🔒 **Type Safety**

Full TypeScript support with consistent interfaces across providers.

### 📈 **Scalability**

Add new providers or extend functionality without breaking existing code.

### 🐛 **Better Error Handling**

Standardized error format across all providers.

## 🚧 Roadmap

### Phase 1: ✅ Foundation (Completed)

- ✅ Payment interfaces
- ✅ Factory pattern
- ✅ MercadoPago provider
- ✅ Mock provider
- ✅ Payment service

### Phase 2: 🔨 Provider Expansion (In Progress)

- ⏳ Complete Stripe implementation
- ⏳ Complete PayPal implementation
- ⏳ MercadoPago refunds
- ⏳ Webhook signature verification

### Phase 3: 🚀 Advanced Features (Planned)

- 📋 Payment analytics
- 📋 Subscription support
- 📋 Marketplace payments
- 📋 Currency conversion
- 📋 Payment method management

## 📝 Examples

Check out complete examples in:

- `src/examples/payment-usage-example.ts`
- `src/controllers/payment/payment-abstraction.controller.ts`

## 🤝 Contributing

## 🆕 Domain Types Additions (Workstream 4)

Recent hardening introduced a thin domain layer to decouple provider interfaces from controller + DB concerns:

- `PaymentDBRecord`: Shape of the `payments` table rows (lenient on numeric/string for Supabase numeric fields).
- `ProviderVerificationResult`: Normalized verification output extending provider `PaymentVerification` while allowing flexible status/currency/payment_method fallbacks.
- `RefundRequestBody`: Controller-facing input (accepts `number | string` amount, maps reason to canonical union).
- `RefundReason`: Central enum of supported refund reasons.
- `UnifiedWebhookEvent`: Wrapper used by webhook controller to capture normalization (provider, normalized id/type, raw body, headers, signature, timestamp).

Webhook controller now builds a `UnifiedWebhookEvent` for MercadoPago, enabling future multi-provider unions without rewriting handler logic.

Controller Refactors:

- `payment-abstraction.controller.ts`: Strong typing for init, verification (uses `ProviderVerificationResult`), refunds reason validation.
- `mercadopago.controller.ts`: Replaced `any` with local typed `QueriedOrder`/`QueriedOrderItem`, enforced numeric coercion safety, typed mapped payment list.
- `webhook.controller.ts`: Normalization + event typing (removes broad `any`).

Next Extension Ideas:

- Discriminated union over providers for `UnifiedWebhookEvent.normalized`.
- Central enum for internal payment lifecycle distinct from provider raw statuses.
- Mapper utilities (`mapVerificationToDB`, `mapWebhookToStatusTransition`).

These changes reduce untyped surfaces, simplify future provider integrations, and isolate provider-specific drift.

To add a new payment provider:

1. Create `src/payment/your-provider.payment.ts`
2. Implement `IPaymentProvider` interface
3. Add provider to `PaymentFactory`
4. Add configuration validation
5. Update documentation

---

**Status**: 🟢 **Ready for Production Use**

The payment abstraction system is production-ready with MercadoPago provider fully implemented and Mock provider for testing.
