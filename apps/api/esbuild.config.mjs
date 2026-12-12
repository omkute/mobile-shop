import { build } from 'esbuild';

await build({
  entryPoints: ['src/server.ts'],
  outfile: 'dist/server.js',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  // Runtime packages stay external; our workspace contracts are bundled in.
  external: ['express', 'pg', 'drizzle-orm', 'cookie-parser', 'jose'],
  logLevel: 'info',
});
