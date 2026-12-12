import { z } from 'zod';

const DEV_JWT_SECRET = 'dev-only-insecure-jwt-secret-change-me-please-32chars-minimum';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: z.string().min(1).default('postgresql://volt:volt@localhost:5433/volt'),
  JWT_SECRET: z.string().min(32).optional(),
  WEB_ORIGIN: z.string().url().default('http://localhost:3002'),
});

export interface Config {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  webOrigin: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.parse(env);

  const jwtSecret =
    parsed.JWT_SECRET ?? (parsed.NODE_ENV === 'production' ? undefined : DEV_JWT_SECRET);

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is required in production');
  }

  if (parsed.NODE_ENV === 'production' && jwtSecret === DEV_JWT_SECRET) {
    throw new Error('JWT_SECRET must not use the development-only default in production');
  }

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    databaseUrl: parsed.DATABASE_URL,
    jwtSecret,
    webOrigin: parsed.WEB_ORIGIN,
  };
}
