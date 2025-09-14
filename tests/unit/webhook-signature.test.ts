import { HmacSha256Verifier, MercadoPagoPassThroughVerifier, CompositeSignatureVerifier } from '../../src/payment/webhook-signature';

function makeRaw(body: any) { return JSON.stringify(body); }

describe('Webhook Signature Verifier', () => {
  const secret = 'test_secret_123';
  const body = { event: 'payment.succeeded', id: 'evt_1' };
  const raw = makeRaw(body);
  const crypto = require('crypto');
  const validSig = crypto.createHmac('sha256', secret).update(raw).digest('hex');

  const hmac = new HmacSha256Verifier(['stripe'], 'stripe-signature', 'STRIPE_WEBHOOK_SECRET');
  const mp = new MercadoPagoPassThroughVerifier();
  const composite = new CompositeSignatureVerifier([mp, hmac]);

  beforeAll(() => {
    process.env.STRIPE_WEBHOOK_SECRET = secret;
  });

  test('valid HMAC signature', () => {
    const res = composite.verify({ provider: 'stripe', rawBody: raw, headers: { 'stripe-signature': validSig } });
    expect(res.valid).toBe(true);
    expect(res.reason).toBeUndefined();
  });

  test('invalid HMAC signature', () => {
    const res = composite.verify({ provider: 'stripe', rawBody: raw, headers: { 'stripe-signature': 'bad' } });
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('signature-mismatch');
  });

  test('missing signature header', () => {
    const res = composite.verify({ provider: 'stripe', rawBody: raw, headers: {} });
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('missing-signature-header');
  });

  test('mercadopago pass-through without header', () => {
    const res = composite.verify({ provider: 'mercadopago', rawBody: raw, headers: {} });
    expect(res.valid).toBe(true);
    expect(res.reason).toBe('no-cryptographic-signature-present');
  });
});
