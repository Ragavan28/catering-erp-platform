import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().default('postgresql://catering:catering_dev@localhost:5432/catering_erp?schema=public'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(16).default('dev-insecure-secret-change-in-production-min32'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  ALLOW_DEMO_AUTH: z.enum(['true', 'false']).default('true'),
  STORAGE_PROVIDER: z.enum(['local', 's3', 'r2', 'supabase', 'minio']).default('local'),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().default('catering-erp-media'),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_PUBLIC_BASE_URL: z.string().optional(),
  LOCAL_UPLOAD_DIR: z.string().default('./uploads'),
  MAX_IMAGE_UPLOAD_MB: z.coerce.number().positive().default(10),
  AI_PROVIDER: z.enum(['mock', 'openai', 'gemini', 'anthropic']).default('mock'),
  AI_MODEL: z.string().default('mock-erp-v1'),
  AI_API_KEY: z.string().optional(),
  AI_BASE_URL: z.string().optional(),
  AI_MAX_TOKENS: z.coerce.number().int().positive().default(2048),
  AI_REQUIRE_HUMAN_APPROVAL: z.enum(['true', 'false']).default('true'),
});

export const env = envSchema.parse(process.env);
export type AppEnv = typeof env;
