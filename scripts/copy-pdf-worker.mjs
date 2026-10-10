import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');
const dest = resolve(root, 'public/pdf.worker.min.mjs');

if (!existsSync(src)) {
  console.warn(`[copy-pdf-worker] ${src} not found; skipping (run npm install).`);
} else {
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}
