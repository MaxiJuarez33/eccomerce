/**
 * Payment Factory - Creates payment provider instances based on configuration
 */

import { log } from '../config';
import { 
  IPaymentProvider, 
  PaymentConfig, 
  PaymentProvider, 
  Currency
} from '../interfaces/payment.interface';

// Import all providers statically to avoid dynamic import issues
import { MercadoPagoProvider } from './mercadopago.payment';
import { MockPaymentProvider } from './mock.payment';
import { PayPalProvider } from './paypal.payment';
import { StripeProvider } from './stripe.payment';

export class PaymentFactory {
  private static instances: Map<PaymentProvider, IPaymentProvider> = new Map();

  /**
   * Creates or returns a payment provider instance
   */
  static async createProvider(config: PaymentConfig): Promise<IPaymentProvider> {
    // Check if we already have an instance for this provider
    const existingInstance = this.instances.get(config.provider);
    if (existingInstance && existingInstance.isConfigured()) {
      return existingInstance;
    }

    let provider: IPaymentProvider;

    switch (config.provider) {
      case 'mercadopago':
        provider = new MercadoPagoProvider();
        break;
        
      case 'stripe':
        provider = new StripeProvider();
        break;
        
      case 'paypal':
        provider = new PayPalProvider();
        break;
        
      case 'mock':
        provider = new MockPaymentProvider();
        break;
        
      default:
        throw new Error(`Unsupported payment provider: ${config.provider}`);
    }

    // Configure the provider
    await provider.configure(config);
    
    // Cache the instance
    this.instances.set(config.provider, provider);
    
    return provider;
  }

  /**
   * Creates payment configuration from environment variables
   */
  static getPaymentConfig(): PaymentConfig {
    const provider = (process.env.PAYMENT_PROVIDER || 'mercadopago') as PaymentProvider;
    const environment = (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox') as 'production' | 'sandbox';
    
    const currencyEnv = (process.env.PAYMENT_CURRENCY || 'ARS').toUpperCase();
    const currency: Currency = ['ARS','USD','EUR','BRL','MXN'].includes(currencyEnv) ? (currencyEnv as Currency) : 'ARS';

    const baseConfig: PaymentConfig = {
      provider,
      environment,
      currency,
      successUrl: process.env.PAYMENT_SUCCESS_URL || `${process.env.FRONTEND_URL}/order/success`,
      failureUrl: process.env.PAYMENT_FAILURE_URL || `${process.env.FRONTEND_URL}/order/failure`,
      pendingUrl: process.env.PAYMENT_PENDING_URL || `${process.env.FRONTEND_URL}/order/pending`,
      webhookUrl: process.env.PAYMENT_WEBHOOK_URL || `${process.env.BACKEND_URL}/api/payments/webhook`
    };

    switch (provider) {
      case 'mercadopago':
        return {
          ...baseConfig,
          mercadopagoAccessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
          mercadopagoPublicKey: process.env.MERCADOPAGO_PUBLIC_KEY
        };
        
      case 'stripe':
        return {
          ...baseConfig,
          stripeSecretKey: process.env.STRIPE_SECRET_KEY,
          stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
          stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET
        };
        
      case 'paypal':
        return {
          ...baseConfig,
          paypalClientId: process.env.PAYPAL_CLIENT_ID,
          paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET
        };
        
      case 'mock':
        return {
          ...baseConfig,
          options: {
            alwaysSucceed: process.env.MOCK_PAYMENT_ALWAYS_SUCCEED === 'true',
            delay: parseInt(process.env.MOCK_PAYMENT_DELAY || '1000')
          }
        };
        
      default:
        throw new Error(`Unsupported payment provider in environment: ${provider}`);
    }
  }

  /**
   * Creates multiple providers (useful for fallback scenarios)
   */
  static async createMultiProvider(configs: PaymentConfig[]): Promise<IPaymentProvider[]> {
    const providers = await Promise.all(
      configs.map(config => this.createProvider(config))
    );
    return providers;
  }

  /**
   * Get cached provider if exists
   */
  static getCachedProvider(provider: PaymentProvider): IPaymentProvider | null {
    return this.instances.get(provider) || null;
  }

  /**
   * Clear all cached instances (useful for testing)
   */
  static clearCache(): void {
    this.instances.clear();
  }

  /**
   * Get all available providers
   */
  static getAvailableProviders(): PaymentProvider[] {
    return ['mercadopago', 'stripe', 'paypal', 'mock'];
  }

  /**
   * Validate configuration for a provider
   */
  static validateConfig(config: PaymentConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.provider) {
      errors.push('Provider is required');
    }

    switch (config.provider) {
      case 'mercadopago':
        if (!config.mercadopagoAccessToken) {
          errors.push('MercadoPago access token is required');
        }
        break;
        
      case 'stripe':
        if (!config.stripeSecretKey) {
          errors.push('Stripe secret key is required');
        }
        if (!config.stripePublishableKey) {
          errors.push('Stripe publishable key is required');
        }
        break;
        
      case 'paypal':
        if (!config.paypalClientId) {
          errors.push('PayPal client ID is required');
        }
        if (!config.paypalClientSecret) {
          errors.push('PayPal client secret is required');
        }
        break;
        
      case 'mock':
        // Mock provider doesn't need special validation
        break;
        
      default:
        errors.push(`Unknown provider: ${config.provider}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Health check for all cached providers
   */
  static async healthCheckAll(): Promise<Record<PaymentProvider, boolean>> {
    const results: Record<PaymentProvider, boolean> = {
      mercadopago: false,
      stripe: false,
      paypal: false,
      mock: false
    };
    
    for (const [provider, instance] of this.instances) {
      try {
        results[provider] = await instance.healthCheck();
      } catch (error) {
  log.error('Payment provider health check failed', { error, provider, module: 'payment' });
        results[provider] = false;
      }
    }
    
    return results;
  }
}
