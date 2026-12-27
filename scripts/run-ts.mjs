import { build } from 'esbuild';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Bundle and execute a TypeScript entry point without leaving build artifacts in the repo. */
const entry = process.argv[2];
if (!entry) {
  console.error('Usage: node scripts/run-ts.mjs <entry.ts> [args...]');
  process.exit(1);
}

process.argv = [process.argv[0], entry, ...process.argv.slice(3)];

const result = await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'error',
});

const dir = await mkdtemp(join(tmpdir(), 'donut-sort-ts-'));
const file = join(dir, 'entry.mjs');
try {
  await writeFile(file, result.outputFiles[0].text);
  await import(pathToFileURL(file).href);
} finally {
  await rm(dir, { recursive: true, force: true });
}
