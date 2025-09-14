import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// Schema for environment variables
const envSchema = z.object({
  NODE_ENV: z.enum(['development','production','test']).default('development'),
  PORT: z.string().optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 chars'),
  JWT_EXPIRE: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().optional(),
  REFRESH_TOKEN_EXPIRE_DAYS: z.string().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_API_KEY: z.string().min(10),
  ALLOWED_ORIGINS: z.string().optional(),
  ENABLE_ADMIN_PANELS: z.string().optional(),
  RELAXED_CSP: z.string().optional(),
  DISABLE_PERMISSIONS_POLICY: z.string().optional(),
  METRICS_RATE_LIMIT_MAX: z.string().optional(),
  METRICS_RATE_LIMIT_WINDOW_MS: z.string().optional(),
  METRICS_ALLOWED_IPS: z.string().optional(),
  ENFORCE_JSON_CONTENT_TYPE: z.string().optional(),
  CONTACT_RATE_LIMIT_MAX: z.string().optional(),
  CONTACT_RATE_LIMIT_WINDOW_MS: z.string().optional(),
  CART_RATE_LIMIT_MAX: z.string().optional(),
  CART_RATE_LIMIT_WINDOW_MS: z.string().optional(),
  ENABLE_HSTS: z.string().optional(),
  SECURITY_TXT_CONTACT: z.string().optional(),
  SECURITY_TXT_POLICY_URL: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Fail fast with aggregated errors
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment configuration');
  parsed.error.issues.forEach((issue: any) => console.error(` - ${issue.path.join('.')}: ${issue.message}`));
  process.exit(1);
}

export const env = parsed.data;

export const config = {
  nodeEnv: env.NODE_ENV,
  port: Number(env.PORT) || 3000,
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRE,
    refreshSecret: env.JWT_REFRESH_SECRET || env.JWT_SECRET,
    refreshExpireDays: Number(env.REFRESH_TOKEN_EXPIRE_DAYS) || 30
  },
  security: {
  allowedOrigins: (env.ALLOWED_ORIGINS || '').split(',').map((o: string) => o.trim()).filter(Boolean),
    relaxedCsp: env.RELAXED_CSP === 'true'
  },
  rateLimits: {
    contact: {
      max: Number(env.CONTACT_RATE_LIMIT_MAX) || 5,
      windowMs: Number(env.CONTACT_RATE_LIMIT_WINDOW_MS) || 60_000
    },
    cart: {
      max: Number(env.CART_RATE_LIMIT_MAX) || 120,
      windowMs: Number(env.CART_RATE_LIMIT_WINDOW_MS) || (15 * 60_000)
    }
  },
  metrics: {
    limiter: {
      max: Number(env.METRICS_RATE_LIMIT_MAX) || 30,
      windowMs: Number(env.METRICS_RATE_LIMIT_WINDOW_MS) || 60_000
    },
    allowedIps: (env.METRICS_ALLOWED_IPS || '').split(',').map(s => s.trim()).filter(Boolean)
  },
  permissionsPolicy: {
    disabled: env.DISABLE_PERMISSIONS_POLICY === 'true'
  },
  enforcement: {
    jsonContentType: env.ENFORCE_JSON_CONTENT_TYPE === 'true'
  },
  hsts: {
    enabled: env.ENABLE_HSTS === 'true'
  },
  securityTxt: {
    contact: env.SECURITY_TXT_CONTACT || '',
    policyUrl: env.SECURITY_TXT_POLICY_URL || ''
  },
  features: {
    adminPanels: env.ENABLE_ADMIN_PANELS === 'true'
  }
};

export default config;
