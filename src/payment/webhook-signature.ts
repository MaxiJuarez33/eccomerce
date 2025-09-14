// src/payment/webhook-signature.ts
// Generic webhook signature abstraction layer
// Provides a pluggable mechanism to verify incoming webhook signatures from multiple providers

import crypto from 'crypto';
import { log } from '../config';

export interface SignatureVerificationContext {
  provider: string;
  rawBody: string | Buffer;
  headers: Record<string, any>;
  secret?: string;
}

export interface SignatureVerifierResult {
  valid: boolean;
  reason?: string;
  algorithm?: string;
  provider?: string;
}

export interface IWebhookSignatureVerifier {
  supports(provider: string): boolean;
  verify(ctx: SignatureVerificationContext): SignatureVerifierResult;
}

// Simple HMAC SHA256 verifier (Stripe-style) placeholder
export class HmacSha256Verifier implements IWebhookSignatureVerifier {
  constructor(private readonly providers: string[], private readonly headerName: string, private readonly secretEnvKey: string) {}
  supports(provider: string): boolean { return this.providers.includes(provider); }
  verify(ctx: SignatureVerificationContext): SignatureVerifierResult {
    try {
      const secret = ctx.secret || process.env[this.secretEnvKey];
      if (!secret) return { valid: false, reason: 'missing-secret', provider: ctx.provider };
      const signatureHeader = ctx.headers[this.headerName];
      if (!signatureHeader) return { valid: false, reason: 'missing-signature-header', provider: ctx.provider };
      const raw = typeof ctx.rawBody === 'string' ? ctx.rawBody : ctx.rawBody.toString('utf8');
      const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
      const provided = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;
      const expectedBuf = Buffer.from(expected, 'utf8');
      const providedBuf = Buffer.from(provided, 'utf8');
      if (expectedBuf.length !== providedBuf.length) {
        return { valid: false, reason: 'signature-mismatch', algorithm: 'HMAC-SHA256', provider: ctx.provider };
      }
      const valid = crypto.timingSafeEqual(expectedBuf, providedBuf);
      return { valid, reason: valid ? undefined : 'signature-mismatch', algorithm: 'HMAC-SHA256', provider: ctx.provider };
    } catch (error) {
      log.error('Signature verification error', { error, provider: ctx.provider });
      return { valid: false, reason: 'verification-error', provider: ctx.provider };
    }
  }
}

// MercadoPago placeholder verifier – currently MP does not send a traditional HMAC signature header in basic integrations.
export class MercadoPagoPassThroughVerifier implements IWebhookSignatureVerifier {
  supports(provider: string): boolean { return provider === 'mercadopago'; }
  verify(ctx: SignatureVerificationContext): SignatureVerifierResult {
    // Placeholder: MercadoPago webhooks often rely on notification URL secrecy + optional custom headers
    // We mark as valid but log absence of cryptographic signature for transparency.
    if (!ctx.headers['x-signature-id']) {
      log.warn('MercadoPago webhook without x-signature-id header', { provider: ctx.provider });
      return { valid: true, reason: 'no-cryptographic-signature-present', provider: ctx.provider };
    }
    return { valid: true, provider: ctx.provider };
  }
}

// Composite verifier
export class CompositeSignatureVerifier implements IWebhookSignatureVerifier {
  constructor(private readonly verifiers: IWebhookSignatureVerifier[]) {}
  supports(_provider: string): boolean { return true; }
  verify(ctx: SignatureVerificationContext): SignatureVerifierResult {
    for (const v of this.verifiers) {
      if (v.supports(ctx.provider)) return v.verify(ctx);
    }
    return { valid: false, reason: 'no-verifier-found', provider: ctx.provider };
  }
}

// Factory instance (can be imported where needed)
export const signatureVerifier = new CompositeSignatureVerifier([
  new MercadoPagoPassThroughVerifier(),
  new HmacSha256Verifier(['stripe'], 'stripe-signature', 'STRIPE_WEBHOOK_SECRET'),
]);
