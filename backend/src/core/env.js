import fs from 'node:fs';
import crypto from 'node:crypto';

export function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const list = (v, d = '') => String(v ?? d).split(',').map((s) => s.trim()).filter(Boolean);
const bool = (v, d) => (v === undefined || v === '' ? d : /^(1|true|yes)$/i.test(v));
const num = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));

let cached;
export function config() {
  if (cached) return cached;
  const e = process.env;
  const prod = e.NODE_ENV === 'production';
  let secret = e.SESSION_SECRET;
  if (!secret || secret.startsWith('change-me')) {
    if (prod) throw new Error('SESSION_SECRET must be set in production');
    secret = crypto.randomBytes(32).toString('hex');
    console.warn('  ⚠ SESSION_SECRET 미설정 — 임시 키 사용 (재시작 시 로그인 만료)');
  }
  cached = {
    prod,
    port: num(e.PORT, 8080),
    serveFrontend: bool(e.SERVE_FRONTEND, true),
    allowedOrigins: list(e.ALLOWED_ORIGINS, 'http://localhost:8080'),
    sessionSecret: secret,
    sessionDays: num(e.SESSION_DAYS, 14),
    enabledModules: list(e.ENABLED_MODULES, 'auth,business,studios,media,bookings,payments,settlements,admin,legal,notices,social'),
    googleClientId: e.GOOGLE_CLIENT_ID || '',
    adminEmails: list(e.ADMIN_EMAILS).map((s) => s.toLowerCase()),
    devLogin: bool(e.DEV_LOGIN, !prod) && !prod,
    ntsServiceKey: e.NTS_SERVICE_KEY || '',
    mapProvider: e.MAP_PROVIDER || 'leaflet',
    googleMapsApiKey: e.GOOGLE_MAPS_API_KEY || '',
    googleMapId: e.GOOGLE_MAP_ID || 'DEMO_MAP_ID',
    commissionRate: num(e.COMMISSION_RATE, 0.1),
    fxKrwPerUsd: num(e.FX_KRW_PER_USD, 1400),
    requestConfirmHours: num(e.REQUEST_CONFIRM_HOURS, 12),
    maxUploadMb: num(e.MAX_UPLOAD_MB, 3),
    paymentProvider: e.PAYMENT_PROVIDER || 'mock',
    // 환불 규칙 (수업 시작 기준 남은 시간 → 환불율). 법률 검토 후 확정할 것.
    refundRules: [
      { hoursBefore: 24, rate: 1.0 },
      { hoursBefore: 3, rate: 0.5 },
      { hoursBefore: 0, rate: 0 }
    ]
  };
  return cached;
}
