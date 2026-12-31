import fs from 'node:fs';
import path from 'node:path';

export class HttpError extends Error {
  constructor(status, code, message, extra) { super(message || code); this.status = status; this.code = code; this.extra = extra; }
}
export const bad = (code, msg, extra) => new HttpError(400, code, msg, extra);
export const notFound = (what = 'resource') => new HttpError(404, 'not_found', `${what} not found`);

export class Router {
  constructor() { this.routes = []; }
  add(method, pattern, ...handlers) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    this.routes.push({ method, re, keys, handlers, pattern });
  }
  get(p, ...h) { this.add('GET', p, ...h); }
  post(p, ...h) { this.add('POST', p, ...h); }
  patch(p, ...h) { this.add('PATCH', p, ...h); }
  put(p, ...h) { this.add('PUT', p, ...h); }
  delete(p, ...h) { this.add('DELETE', p, ...h); }
  match(method, pathname) {
    let methodMismatch = false;
    for (const r of this.routes) {
      const m = pathname.match(r.re);
      if (!m) continue;
      if (r.method !== method) { methodMismatch = true; continue; }
      const params = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      return { route: r, params };
    }
    return methodMismatch ? 'method' : null;
  }
}

function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limitBytes) { reject(new HttpError(413, 'payload_too_large', 'Request body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(bad('invalid_json', 'Body must be JSON')); }
    });
    req.on('error', reject);
  });
}

export function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data ?? null));
}

export async function handle(router, req, res, url, ctx) {
  try {
    const m = router.match(req.method, url.pathname);
    if (m === 'method') throw new HttpError(405, 'method_not_allowed');
    if (!m) throw notFound('endpoint');
    req.params = m.params;
    req.query = Object.fromEntries(url.searchParams);
    req.body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) ? await readBody(req, (ctx.cfg.maxUploadMb * 1.4 + 1) * 1024 * 1024) : {};
    let out;
    for (const h of m.route.handlers) { out = await h(req, ctx, res); if (res.writableEnded) return; }
    send(res, req.method === 'POST' ? 201 : 200, out);
  } catch (err) {
    if (err instanceof HttpError) return send(res, err.status, { error: err.code, message: err.message, ...(err.extra || {}) });
    console.error(err);
    send(res, 500, { error: 'internal', message: 'Internal server error' });
  }
}

export function applyCors(req, res, cfg) {
  const origin = req.headers.origin;
  if (origin && (cfg.allowedOrigins.includes(origin) || cfg.allowedOrigins.includes('*'))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return true; }
  return false;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

export function serveStatic(res, root, reqPath, spaFallback = false) {
  const safe = path.normalize(decodeURIComponent(reqPath)).replace(/^(\.\.[/\\])+/, '');
  let file = path.join(root, safe);
  if (!file.startsWith(path.resolve(root))) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    if (spaFallback && !path.extname(safe)) file = path.join(root, 'index.html');
    else { res.writeHead(404).end('Not found'); return; }
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

/** 간단한 IP 기반 rate limit (메모리) */
const buckets = new Map();
export function rateLimit(key, max, windowMs) {
  return (req) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
    const k = `${key}:${ip}`; const now = Date.now();
    const b = buckets.get(k) || { n: 0, t: now };
    if (now - b.t > windowMs) { b.n = 0; b.t = now; }
    b.n++; buckets.set(k, b);
    if (b.n > max) throw new HttpError(429, 'rate_limited', 'Too many requests. Try again later.');
  };
}
