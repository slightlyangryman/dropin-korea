import crypto from 'node:crypto';
import { HttpError } from './http.js';

const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('base64url');

export function issueToken(userId, cfg) {
  const payload = b64(JSON.stringify({ uid: userId, exp: Date.now() + cfg.sessionDays * 864e5 }));
  return `${payload}.${sign(payload, cfg.sessionSecret)}`;
}

export function verifyToken(token, cfg) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = sign(payload, cfg.sessionSecret);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}

export async function attachUser(req, ctx) {
  const h = req.headers.authorization || '';
  const p = verifyToken(h.startsWith('Bearer ') ? h.slice(7) : '', ctx.cfg);
  const u = p ? ctx.db.get('users', p.uid) : null;
  req.user = u && !u.deletedAt ? u : null;
}

/* ───── Guards (route handler로 사용) ───── */
export const requireAuth = (req) => { if (!req.user) throw new HttpError(401, 'auth_required', 'Please sign in'); };
export const requireRole = (...roles) => (req) => {
  requireAuth(req);
  if (!roles.includes(req.user.role)) throw new HttpError(403, 'forbidden', 'Insufficient role');
};

export function publicUser(u) {
  if (!u) return null;
  const { googleSub, ...rest } = u;
  return rest;
}
