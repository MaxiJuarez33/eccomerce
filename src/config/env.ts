import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

// Schema for environment variables
const envSchema = z.object({
  NODE_ENV: z.enum(['development','production','test']).default('development'),
  PORT: z.string().optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 chars'),
  JWT_EXPIRE: z.string().default('7d'),
  SUPABASE_URL: z.string().url(),
  SUPABASE_API_KEY: z.string().min(10),
  ALLOWED_ORIGINS: z.string().optional(),
  ENABLE_ADMIN_PANELS: z.string().optional(),
  RELAXED_CSP: z.string().optional(),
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
    expiresIn: env.JWT_EXPIRE
  },
  security: {
  allowedOrigins: (env.ALLOWED_ORIGINS || '').split(',').map((o: string) => o.trim()).filter(Boolean),
    relaxedCsp: env.RELAXED_CSP === 'true'
  },
  features: {
    adminPanels: env.ENABLE_ADMIN_PANELS === 'true'
  }
};

export default config;
