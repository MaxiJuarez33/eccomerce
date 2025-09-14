/* eslint-disable no-console */
// Lightweight env validation script reused at prebuild
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const schema = z.object({
  JWT_SECRET: z.string().min(32),
  SUPABASE_URL: z.string().url(),
  SUPABASE_API_KEY: z.string().min(10),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error('❌ Missing or invalid required environment variables:');
  for (const issue of result.error.issues as any[]) {
    console.error(` - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

console.log('✅ Environment variables basic check passed');