import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../frontend/node_modules/playwright/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs', 'screenshots');
const PORT = 5179;
const BASE_URL = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;
const MAX_BYTES = 200 * 1024;

const DEMO_USER = {
  id: 1,
  email: 'demo@pavitraair.org',
  full_name: 'Demo Resident',
  role: 'citizen',
  onboarding_completed: true,
  profile: { city: 'New Delhi', state: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209, preferred_language: 'en', onboarding_completed: true },
  household: { children_count: 1, adults_count: 2, elderly_count: 1, has_respiratory_sensitivity: true, has_air_purifier: true },
  lifestyle: { occupation: 'Commuter', transportation_method: 'Metro', daily_commute_km: 14, outdoor_exercise_frequency: 'Moderate' },
};

const RECS_BY_LANG = {
  en: {
    summary: 'Severe particulate inversion detected in New Delhi. Shift outdoor workouts indoors and run HEPA purification.',
    rec: { title: 'Use N95 Mask Outdoors', description: 'Fine PM2.5 exceeds safe limits during morning inversion.', action: 'Wear a fitted N95/FFP2 respirator during transit.', reason: 'Elevated particulate matter (US AQI 285).', personalization: 'Adjusted for household respiratory sensitivity.', expected_benefit: 'Reduces fine particle inhalation by >90%.' },
  },
  hi: {
    summary: 'नई दिल्ली में गंभीर कण प्रदूषण की परत बनी हुई है। बाहरी व्यायाम घर के अंदर करें और HEPA एयर प्यूरीफायर चलाएं।',
    rec: { title: 'बाहर N95 मास्क पहनें', description: 'सुबह के स्मॉग के दौरान PM2.5 सुरक्षित सीमा से अधिक है।', action: 'यात्रा के समय फिटेड N95/FFP2 मास्क का उपयोग करें।', reason: 'वायु गुणवत्ता सूचकांक (US AQI 285) अत्यंत अस्वस्थ है।', personalization: 'परिवार की श्वसन संवेदनशीलता के अनुसार अनुशंसित।', expected_benefit: 'सूक्ष्म कणों के श्वसन को 90% से अधिक कम करता है।' },
  },
  gu: {
    summary: 'નવી દિલ્હીમાં ગંભીર રજકણ પ્રદૂષણ છે. બહારની કસરત ઘરની અંદર કરો અને HEPA પ્યુરિફાયર ચાલુ રાખો.',
    rec: { title: 'બહાર N95 માસ્ક પહેરો', description: 'સવારના ધુમ્મસ દરમિયાન PM2.5 સલામત મર્યાદાથી વધુ છે.', action: 'મુસાફરી દરમિયાન ફિટેડ N95/FFP2 માસ્કનો ઉપયોગ કરો.', reason: 'હવા ગુણવત્તા સૂચકાંક (US AQI 285) અત્યંત અસ્વસ્થ છે.', personalization: 'પરિવારની શ્વસન સંવેદનશીલતા મુજબ ભલામણ.', expected_benefit: 'સૂક્ષ્મ રજકણોનો શ્વાસમાં પ્રવેશ 90%થી વધુ ઘટાડે છે.' },
  },
};

function buildForecastPoints() {
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
    return { timestamp: `${dt}T09:00:00Z`, aqi: 245 + ((i * 19) % 75), pm25: 138 + i * 9, pm10: 215 + i * 11, category: 'Very Unhealthy' };
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for Vite at ${url}`);
}

async function installApiMocks(page) {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    if (!p.startsWith('/api/')) return route.continue();
    const json = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });

    if (p.includes('/api/health')) return json({ status: 'healthy', app_name: 'PavitraAir API', database_connected: true, version: '1.0.0' });
    if (p.endsWith('/api/auth/me') || p.endsWith('/api/auth/refresh')) return json({ success: true, data: p.endsWith('/refresh') ? { access_token: 'demo_token', token_type: 'bearer', expires_in: 1800, user: DEMO_USER } : DEMO_USER });
    if (p.includes('/api/air-quality/current')) return json({ success: true, data: { location: 'New Delhi', latitude: 28.6139, longitude: 77.209, aqi: 285, category: 'Very Unhealthy', pm25: 165.4, pm10: 245.0, co: 1120, no2: 64.2, so2: 14.8, o3: 32.5, aqi_standard: 'US AQI (EPA Breakpoints)', category_meta: { alert: 'Avoid prolonged outdoor exertion.' } } });
    if (p.includes('/api/air-quality/forecast') || p.includes('/api/air-quality/history')) return json({ success: true, data: { location: 'New Delhi', points: buildForecastPoints(), forecast: buildForecastPoints(), history: buildForecastPoints() } });
    if (p.includes('/api/weather/current')) return json({ success: true, data: { temperature: 21.4, humidity: 64, wind_speed: 6.5, wind_direction: 310, weather_description: 'Winter Haze' } });
    if (p.includes('/api/recommendations/status')) return json({ success: true, data: { provider: 'google_gemini', model: 'gemini-3.6-flash', is_configured: true, fallback_available: true, features: ['Deterministic Rule-Based Fallback'] } });
    if (p.includes('/api/recommendations/personalized')) {
      const lang = url.searchParams.get('lang') || 'en';
      const entry = RECS_BY_LANG[lang] || RECS_BY_LANG.en;
      return json({ success: true, data: { summary: entry.summary, overall_status: 'unhealthy', generation_source: 'gemini', limitations: 'Preventive environmental guidance only.', recommendations: [{ id: 'rec_1', category: 'outdoor_safety', priority: 'high', difficulty: 'easy', environmental_context: 'US AQI 285', ...entry.rec }], data_context: { location: 'New Delhi', aqi: 285, category: 'Very Unhealthy', pm25: 165.4, aqi_standard: 'US AQI', generated_at: new Date().toISOString() } } });
    }
    if (p.includes('/api/locations/defaults') || p.includes('/api/locations/search')) return json({ success: true, data: { results: [{ name: 'New Delhi', state: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 }] } });
    return json({ success: true, data: {} });
  });
}

async function saveWebp(page, fileName) {
  const png = await page.screenshot({ type: 'png' });
  const b64 = png.toString('base64');
  const dataUrl = await page.evaluate(async (imgB64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${imgB64}`;
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    return canvas.toDataURL('image/webp', 0.85);
  }, b64);
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  const outPath = path.join(OUT_DIR, fileName);
  fs.writeFileSync(outPath, buf);
  console.log(`${fileName}: ${(buf.length / 1024).toFixed(1)} KB`);
  if (buf.length > MAX_BYTES) throw new Error(`${fileName} exceeds 200 KB limit (${buf.length} bytes)`);
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let viteProc = null;
  if (!process.env.BASE_URL) {
    viteProc = spawn(
      process.execPath,
      [path.join(ROOT, 'frontend', 'node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
      { cwd: path.join(ROOT, 'frontend'), stdio: ['ignore', 'ignore', 'pipe'] }
    );
    viteProc.stderr.on('data', (chunk) => process.stderr.write(chunk));
    await waitForServer(BASE_URL);
  }
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await installApiMocks(page);

    await page.goto(`${BASE_URL}/#landing`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await saveWebp(page, 'landing.webp');

    await page.goto(`${BASE_URL}/#dashboard`, { waitUntil: 'networkidle' });
    await page.getByText('US AQI').first().waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(600);
    await saveWebp(page, 'dashboard-en.webp');

    await page.getByRole('button', { name: 'Switch to हिंदी' }).click();
    await page.getByText('डैशबोर्ड').first().waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForTimeout(500);
    await saveWebp(page, 'dashboard-hi.webp');

    await page.getByRole('button', { name: 'Switch to ગુજરાતી' }).click();
    await page.getByText('ડેશબોર્ડ').first().waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForTimeout(500);
    await saveWebp(page, 'dashboard-gu.webp');

    await page.getByRole('button', { name: 'Switch to English' }).click();
    await page.getByText('Dashboard').first().waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForTimeout(400);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(400);
    await saveWebp(page, 'dashboard-mobile.webp');
  } finally {
    await browser.close();
    if (viteProc) viteProc.kill();
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
