import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { PasswordHasher } from '../../application/ports/password-hasher';

const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

interface ParsedHash {
  n: number;
  r: number;
  p: number;
  salt: Buffer;
  hash: Buffer;
}

const MAXMEM = 32 * 1024 * 1024;

function derive(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, { N: n, r, p, maxmem: MAXMEM }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

function parse(stored: string): ParsedHash | null {
  const parts = stored.split(':');
  if (parts.length !== 7 || parts[0] !== 'scrypt' || parts[1] !== 'v1') return null;

  const n = Number(parts[2]);
  const r = Number(parts[3]);
  const p = Number(parts[4]);
  if (n !== N || r !== R || p !== P) return null;

  try {
    const salt = Buffer.from(parts[5]!, 'base64');
    const hash = Buffer.from(parts[6]!, 'base64');
    if (salt.length !== SALT_LENGTH || hash.length !== KEY_LENGTH) return null;
    return { n, r, p, salt, hash };
  } catch {
    return null;
  }
}

export class ScryptPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const key = await derive(password, salt, N, R, P);
    return `scrypt:v1:${N}:${R}:${P}:${salt.toString('base64')}:${key.toString('base64')}`;
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const parsed = parse(stored);
    if (!parsed) return false;

    let key: Buffer;
    try {
      key = await derive(password, parsed.salt, parsed.n, parsed.r, parsed.p);
    } catch {
      return false;
    }

    if (key.length !== parsed.hash.length) return false;
    return timingSafeEqual(key, parsed.hash);
  }
}
