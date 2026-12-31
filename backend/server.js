import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, config } from './src/core/env.js';
import { Router, handle, serveStatic, applyCors } from './src/core/http.js';
import { JsonStore } from './src/core/db.js';
import { attachUser } from './src/core/auth.js';
import { loadModules } from './src/modules/index.js';
import { ensureSeed } from './src/core/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(__dirname, '.env'));
const cfg = config();

const db = new JsonStore(process.env.DB_FILE || path.join(__dirname, 'data', 'db.json'));
ensureSeed(db, cfg);

const router = new Router();
const ctx = { db, cfg, paths: { root: __dirname, uploads: path.join(__dirname, 'uploads'), content: path.join(__dirname, 'content') } };
const loaded = await loadModules(router, ctx);

router.get('/api/health', () => ({ ok: true, modules: loaded, time: new Date().toISOString() }));

const frontendDir = path.resolve(__dirname, '..', 'frontend');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (url.pathname.startsWith('/api/')) {
    if (applyCors(req, res, cfg)) return;
    await attachUser(req, ctx);
    return handle(router, req, res, url, ctx);
  }
  if (url.pathname.startsWith('/uploads/')) return serveStatic(res, ctx.paths.uploads, url.pathname.slice('/uploads'.length));
  if (cfg.serveFrontend) return serveStatic(res, frontendDir, url.pathname, true);
  res.writeHead(404).end('Not found');
});

server.listen(cfg.port, () => {
  console.log(`\n  Drop-in Korea API  →  http://localhost:${cfg.port}`);
  console.log(`  modules: ${loaded.join(', ')}`);
  if (cfg.devLogin) console.log('  ⚠ DEV_LOGIN=true (테스트 로그인 활성화 — 운영 전 false로 변경)');
  if (!cfg.googleClientId) console.log('  ⚠ GOOGLE_CLIENT_ID 미설정 — Google 로그인 버튼 비활성');
});
