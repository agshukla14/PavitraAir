import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIST_DIR = path.resolve(__dirname, '../frontend/dist');
const INDEX_HTML = path.join(DIST_DIR, 'index.html');
const BUDGET_KB = 90;
const BUDGET_BYTES = BUDGET_KB * 1024;

if (!fs.existsSync(INDEX_HTML)) {
  console.error(`Error: ${INDEX_HTML} not found. Run 'npm run build' inside frontend/ first.`);
  process.exit(1);
}

const html = fs.readFileSync(INDEX_HTML, 'utf8');

// Find all entry scripts: <script type="module" crossorigin src="/assets/...">
const scriptMatches = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map((m) => m[1]);

// Find all preloaded modules: <link rel="modulepreload" crossorigin href="/assets/...">
const preloadMatches = [...html.matchAll(/<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+)["']/g)].map(
  (m) => m[1]
);

const allFiles = Array.from(new Set([...scriptMatches, ...preloadMatches]));

console.log('='.repeat(70));
console.log(' PavitraAir Initial Bundle Size Audit (Entry + modulepreloads)');
console.log('='.repeat(70));

let totalBytes = 0;
let totalGzipBytes = 0;

for (const relativePath of allFiles) {
  // Strip leading slash if present
  const cleanPath = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  const filePath = path.join(DIST_DIR, cleanPath);

  if (!fs.existsSync(filePath)) {
    console.warn(`Warning: Referenced file ${filePath} does not exist.`);
    continue;
  }

  const rawBuffer = fs.readFileSync(filePath);
  const gzipBuffer = zlib.gzipSync(rawBuffer);

  const rawSizeKb = (rawBuffer.length / 1024).toFixed(2);
  const gzipSizeKb = (gzipBuffer.length / 1024).toFixed(2);

  console.log(`- ${cleanPath}`);
  console.log(`    Raw:  ${rawSizeKb.padStart(7)} kB | Gzip: ${gzipSizeKb.padStart(7)} kB`);

  totalBytes += rawBuffer.length;
  totalGzipBytes += gzipBuffer.length;
}

const totalRawKb = (totalBytes / 1024).toFixed(2);
const totalGzipKb = (totalGzipBytes / 1024).toFixed(2);

console.log('-'.repeat(70));
console.log(`Total Initial Load JS:   ${totalRawKb} kB (Raw) | ${totalGzipKb} kB (Gzip)`);
console.log(`Strict Budget Limit:    ${BUDGET_KB}.00 kB (Gzip)`);
console.log('='.repeat(70));

if (totalGzipBytes > BUDGET_BYTES) {
  console.error(
    `❌ FAILED: Initial JS bundle gzip size (${totalGzipKb} kB) exceeds strict budget of ${BUDGET_KB} kB by ${(
      totalGzipBytes / 1024 -
      BUDGET_KB
    ).toFixed(2)} kB.`
  );
  process.exit(1);
} else {
  console.log(
    `✅ PASSED: Initial JS bundle gzip size (${totalGzipKb} kB) is well within the strict ${BUDGET_KB} kB budget! (${(
      BUDGET_KB -
      totalGzipBytes / 1024
    ).toFixed(2)} kB headroom)`
  );
  process.exit(0);
}
