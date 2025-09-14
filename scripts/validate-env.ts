/* eslint-disable no-console */
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

// ---------------- Categorías ----------------
// Core runtime + platform
const coreSchema = z.object({
  NODE_ENV: z.enum(['development','production','test']).default('development'),
  PORT: z.string().optional(),
});

// Auth / Security (mínimos obligatorios)
const authSchema = z.object({
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 chars'),
  JWT_EXPIRE: z.string().optional(),
});

// Supabase / DB (usamos supabase como mínimo actual)
const supabaseSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_API_KEY: z.string().min(10),
});

// Payment provider (solo validar si mercadopago elegido, se hace lógica condicional abajo)
const paymentVars = [
  'PAYMENT_PROVIDER','MERCADOPAGO_ACCESS_TOKEN','MERCADOPAGO_PUBLIC_KEY',
  'STRIPE_SECRET_KEY','STRIPE_PUBLISHABLE_KEY','STRIPE_WEBHOOK_SECRET',
  'PAYPAL_CLIENT_ID','PAYPAL_CLIENT_SECRET'
];

// Email / Notifications
const emailSchema = z.object({
  RESEND_API_KEY: z.string().optional(),
  FROM_EMAIL: z.string().optional(),
  FROM_NAME: z.string().optional(),
  EMAIL_PROVIDER: z.string().optional(),
});

// URLs (frontend/backend + payment redirect overrides)
const urlSchema = z.object({
  FRONTEND_URL: z.string().optional(),
  BACKEND_URL: z.string().optional(),
  PAYMENT_SUCCESS_URL: z.string().optional(),
  PAYMENT_FAILURE_URL: z.string().optional(),
  PAYMENT_PENDING_URL: z.string().optional(),
  PAYMENT_WEBHOOK_URL: z.string().optional(),
});

// Rate limiting / security toggles / metrics
const securitySchema = z.object({
  RELAXED_CSP: z.string().optional(),
  DISABLE_PERMISSIONS_POLICY: z.string().optional(),
  ENFORCE_JSON_CONTENT_TYPE: z.string().optional(),
  CONTACT_RATE_LIMIT_MAX: z.string().optional(),
  CONTACT_RATE_LIMIT_WINDOW_MS: z.string().optional(),
  CART_RATE_LIMIT_MAX: z.string().optional(),
  CART_RATE_LIMIT_WINDOW_MS: z.string().optional(),
  METRICS_RATE_LIMIT_MAX: z.string().optional(),
  METRICS_RATE_LIMIT_WINDOW_MS: z.string().optional(),
  METRICS_ALLOWED_IPS: z.string().optional(),
});

// Feature flags
const featureSchema = z.object({
  ENABLE_ADMIN_PANELS: z.string().optional(),
  MOCK_PAYMENT_ALWAYS_SUCCEED: z.string().optional(),
  MOCK_PAYMENT_DELAY: z.string().optional(),
});

// Aggregate minimal mandatory schema (strict superset for exit code)
const mandatoryMerged = coreSchema.merge(authSchema).merge(supabaseSchema);

function groupResult(name: string, schema: z.ZodObject<any>, env: NodeJS.ProcessEnv) {
  const r = schema.safeParse(env);
  return { name, success: r.success, issues: r.success ? [] : r.error.issues };
}

const groups = [
  groupResult('core', coreSchema, process.env),
  groupResult('auth', authSchema, process.env),
  groupResult('supabase', supabaseSchema, process.env),
  groupResult('email', emailSchema, process.env),
  groupResult('urls', urlSchema, process.env),
  groupResult('security', securitySchema, process.env),
  groupResult('features', featureSchema, process.env)
];

// Conditional payment validation
const provider = (process.env.PAYMENT_PROVIDER || 'mercadopago').toLowerCase();
let paymentIssues: string[] = [];
if (provider === 'mercadopago') {
  if (!process.env.MERCADOPAGO_ACCESS_TOKEN) paymentIssues.push('MERCADOPAGO_ACCESS_TOKEN missing');
  if (!process.env.MERCADOPAGO_PUBLIC_KEY) paymentIssues.push('MERCADOPAGO_PUBLIC_KEY missing');
}
if (provider === 'stripe') {
  ['STRIPE_SECRET_KEY','STRIPE_PUBLISHABLE_KEY','STRIPE_WEBHOOK_SECRET'].forEach(v => { if (!process.env[v]) paymentIssues.push(`${v} missing`); });
}
if (provider === 'paypal') {
  ['PAYPAL_CLIENT_ID','PAYPAL_CLIENT_SECRET'].forEach(v => { if (!process.env[v]) paymentIssues.push(`${v} missing`); });
}

const mandatory = mandatoryMerged.safeParse(process.env);

// ---------------- Output formatting ----------------
const pad = (s: string, len = 10) => s.padEnd(len,' ');

console.log('ENV VALIDATION REPORT');
console.log('=====================');
for (const g of groups) {
  const status = g.success ? 'OK' : 'FAIL';
  console.log(`${pad(g.name, 10)} : ${status}`);
  if (!g.success) {
    g.issues.forEach(issue => console.log(`  - ${issue.path.join('.')} :: ${issue.message}`));
  }
}
if (paymentIssues.length > 0) {
  console.log('payment    : FAIL');
  paymentIssues.forEach(i => console.log(`  - ${i}`));
} else {
  console.log('payment    : OK');
}

if (!mandatory.success || paymentIssues.length > 0) {
  console.error('\n❌ Environment invalid. Fix the above issues.');
  process.exit(1);
}

console.log('\n✅ Environment baseline valid');
