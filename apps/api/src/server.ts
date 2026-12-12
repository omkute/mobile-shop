import { loadConfig } from './config';
import { createDb } from './db/client';
import { DrizzleCartRepository } from './infrastructure/repositories/drizzle-cart-repository';
import { DrizzleProductRepository } from './infrastructure/repositories/drizzle-product-repository';
import { DrizzleUserRepository } from './infrastructure/repositories/drizzle-user-repository';
import { JoseSessionTokenIssuer } from './infrastructure/security/jose-session-token';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher';
import { createApp } from './http/app';

const config = loadConfig();
const { db, pool } = createDb(config.databaseUrl);
const sessions = new JoseSessionTokenIssuer(config.jwtSecret);

const app = createApp({
  products: new DrizzleProductRepository(db),
  users: new DrizzleUserRepository(db),
  passwordHasher: new ScryptPasswordHasher(),
  sessionTokens: sessions,
  sessionVerifier: sessions,
  carts: new DrizzleCartRepository(db),
  cookieSecure: config.nodeEnv === 'production',
  allowedOrigins: [config.webOrigin],
});

const server = app.listen(config.port, () => {
  console.log(`[api] listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

let isShuttingDown = false;

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`[api] ${signal} received, shutting down`);

  try {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await pool.end();
  } catch (error) {
    console.error('[api] graceful shutdown failed', error);
    process.exitCode = 1;
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
