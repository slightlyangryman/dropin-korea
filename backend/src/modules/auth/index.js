import { issueToken, requireAuth, publicUser } from '../../core/auth.js';
import { HttpError, bad, rateLimit } from '../../core/http.js';
import { isEmail, str, pick } from '../../core/util.js';
import { verifyGoogleIdToken } from './google.js';
import { scopesFor } from '../../core/rbac.js';

export const name = 'auth';

export const publicConfig = (ctx) => ({ auth: { googleClientId: ctx.cfg.googleClientId, devLogin: ctx.cfg.devLogin } });

/** Google 계정으로 최초 로그인 시 자동 회원 등록 */
function upsertUser(db, cfg, profile, provider) {
  let u = db.find('users', (x) => (profile.sub && x.googleSub === profile.sub) || x.email === profile.email);
  const role = cfg.adminEmails.includes(profile.email) ? 'admin' : null;
  if (u?.deletedAt) throw new HttpError(403, 'account_deleted', 'This account was deleted. Contact support to restore.');
  if (!u) {
    u = db.insert('users', { email: profile.email, name: profile.name, picture: profile.picture || '', provider, googleSub: profile.sub || null, role: role || 'customer', marketingOptIn: false, lastLoginAt: new Date().toISOString() });
  } else {
    db.update('users', u.id, { name: profile.name || u.name, picture: profile.picture || u.picture, googleSub: profile.sub || u.googleSub, lastLoginAt: new Date().toISOString(), ...(role ? { role } : {}) });
  }
  return u;
}

function session(u, ctx) {
  const studios = ctx.db.list('grants', (g) => g.userId === u.id).map((g) => g.studioId);
  return { token: issueToken(u.id, ctx.cfg), user: { ...publicUser(u), studios } };
}

export function register(r, ctx) {
  const { db, cfg } = ctx;
  const limit = rateLimit('auth', 30, 60_000);

  r.post('/api/auth/google', limit, async (req) => {
    if (!req.body.credential) throw bad('missing_credential');
    const profile = await verifyGoogleIdToken(req.body.credential, cfg.googleClientId);
    return session(upsertUser(db, cfg, profile, 'google'), ctx);
  });

  // 개발용 로그인 — DEV_LOGIN=true & NODE_ENV!=production 일 때만
  r.post('/api/auth/dev-login', limit, (req) => {
    if (!cfg.devLogin) throw new HttpError(404, 'not_found');
    const email = str(req.body.email, 120).toLowerCase();
    if (!isEmail(email)) throw bad('invalid_email');
    const u = upsertUser(db, cfg, { email, name: str(req.body.name, 60) || email.split('@')[0] }, 'dev');
    if (req.body.role && ['customer', 'partner', 'admin'].includes(req.body.role)) db.update('users', u.id, { role: req.body.role });
    return session(db.get('users', u.id), ctx);
  });

  r.get('/api/auth/me', requireAuth, (req) => {
    const grants = db.list('grants', (g) => g.userId === req.user.id).map((g) => ({ studioId: g.studioId, scopes: scopesFor(req.user, g.studioId, db) }));
    return { user: publicUser(req.user), grants };
  });

  r.patch('/api/auth/me', requireAuth, (req) => {
    const p = pick(req.body, ['name', 'phone', 'country', 'marketingOptIn', 'lang']);
    if (p.name !== undefined) p.name = str(p.name, 60);
    if (p.phone !== undefined) p.phone = str(p.phone, 30);
    if (p.country !== undefined) p.country = str(p.country, 2).toUpperCase();
    if (p.marketingOptIn !== undefined) p.marketingOptIn = !!p.marketingOptIn;
    return { user: publicUser(db.update('users', req.user.id, p)) };
  });

  // 회원 탈퇴 (전자상거래법 제5조: 가입을 온라인으로 받으면 탈퇴도 온라인으로)
  // 개인정보는 즉시 익명화, 거래기록은 법정 보존기간 동안 분리 보관
  r.delete('/api/auth/me', requireAuth, (req) => {
    db.update('users', req.user.id, { email: `deleted+${req.user.id}@invalid`, name: 'Deleted user', picture: '', phone: '', googleSub: null, deletedAt: new Date().toISOString() });
    db.list('grants', (g) => g.userId === req.user.id).forEach((g) => db.remove('grants', g.id));
    return { ok: true };
  });
}
