import { requireRole, publicUser } from '../../core/auth.js';
import { ALL_SCOPES, SCOPES } from '../../core/rbac.js';
import { bad, notFound } from '../../core/http.js';
import { str, today } from '../../core/util.js';

export const name = 'admin';
const admin = requireRole('admin');
const DEFAULT_PARTNER_SCOPES = ALL_SCOPES;

export function register(r, ctx) {
  const { db } = ctx;

  r.get('/api/admin/scopes', admin, () => SCOPES);

  r.get('/api/admin/stats', admin, () => {
    const bk = db.col('bookings'); const t = today();
    const paid = bk.filter((b) => ['confirmed', 'completed', 'no_show'].includes(b.status));
    return {
      studios: db.list('studios', (s) => s.status === 'active').length,
      users: db.list('users', (u) => !u.deletedAt).length,
      partners: db.list('users', (u) => u.role === 'partner').length,
      pendingApplications: db.list('applications', (a) => a.status === 'pending').length,
      pendingRequests: bk.filter((b) => b.status === 'requested').length,
      bookingsToday: bk.filter((b) => b.date === t && ['confirmed', 'requested'].includes(b.status)).length,
      gmvKRW: paid.reduce((n, b) => n + b.totalKRW, 0),
      commissionKRW: paid.reduce((n, b) => n + b.commissionKRW, 0)
    };
  });

  r.get('/api/admin/bookings', admin, (req) =>
    db.list('bookings', (b) => !req.query.status || b.status === req.query.status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => ({ ...b, studioName: db.get('studios', b.studioId)?.name })));

  r.get('/api/admin/studios', admin, () => db.col('studios').map((s) => ({ ...s, partners: db.list('grants', (g) => g.studioId === s.id).length })));

  /* ───── 회원·권한 ───── */
  r.get('/api/admin/users', admin, () => db.list('users', (u) => !u.deletedAt).map((u) => ({ ...publicUser(u), grants: db.list('grants', (g) => g.userId === u.id) })));
  r.patch('/api/admin/users/:id', admin, (req) => {
    const u = db.get('users', req.params.id); if (!u) throw notFound('user');
    if (!['customer', 'partner', 'admin'].includes(req.body.role)) throw bad('invalid_role');
    if (u.id === req.user.id && req.body.role !== 'admin') throw bad('self_demote', '본인의 관리자 권한은 해제할 수 없습니다.');
    return publicUser(db.update('users', u.id, { role: req.body.role }));
  });

  // 사업자에게 업체 관리 권한 부여/수정 (scope 단위)
  r.put('/api/admin/grants', admin, (req) => {
    const { userId, studioId } = req.body; const scopes = (req.body.scopes || []).filter((s) => ALL_SCOPES.includes(s));
    if (!db.get('users', userId) || !db.get('studios', studioId)) throw notFound('user/studio');
    const ex = db.find('grants', (g) => g.userId === userId && g.studioId === studioId);
    if (!scopes.length) { if (ex) db.remove('grants', ex.id); return { removed: true }; }
    const u = db.get('users', userId); if (u.role === 'customer') db.update('users', userId, { role: 'partner' });
    return ex ? db.update('grants', ex.id, { scopes, grantedBy: req.user.id }) : db.insert('grants', { userId, studioId, scopes, grantedBy: req.user.id });
  });

  /* ───── 사업자 입점 신청 심사 ───── */
  r.get('/api/admin/applications', admin, () => db.col('applications').slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  r.post('/api/admin/applications/:id/approve', admin, (req) => {
    const a = db.get('applications', req.params.id); if (!a || a.status !== 'pending') throw notFound('application');
    let studioId = req.body.studioId;
    if (!studioId) {
      const s = db.insert('studios', {
        name: a.studioName, nameKo: a.studioName, sport: a.sport, city: 'Seoul', district: '', address: a.address, lat: 37.5665, lng: 126.978,
        priceKRW: 20000, durationMin: 60, bookingMode: 'request', languages: ['ko'], amenities: [], status: 'draft', photos: [], social: {}, posts: [], notices: [],
        phone: a.phone, hours: '', description: '', seller: { bizName: a.bizName, owner: a.ownerName, brn: a.brn.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3'), phone: a.phone, address: a.address, ecommerceRegNo: a.ecommerceRegNo }
      });
      studioId = s.id;
    }
    const scopes = (req.body.scopes || DEFAULT_PARTNER_SCOPES).filter((s) => ALL_SCOPES.includes(s));
    const ex = db.find('grants', (g) => g.userId === a.userId && g.studioId === studioId);
    ex ? db.update('grants', ex.id, { scopes }) : db.insert('grants', { userId: a.userId, studioId, scopes, grantedBy: req.user.id });
    const u = db.get('users', a.userId); if (u && u.role === 'customer') db.update('users', u.id, { role: 'partner' });
    return db.update('applications', a.id, { status: 'approved', studioId, reviewedBy: req.user.id, reviewedAt: new Date().toISOString() });
  });
  r.post('/api/admin/applications/:id/reject', admin, (req) => {
    const a = db.get('applications', req.params.id); if (!a || a.status !== 'pending') throw notFound('application');
    return db.update('applications', a.id, { status: 'rejected', note: str(req.body.note, 500), reviewedBy: req.user.id, reviewedAt: new Date().toISOString() });
  });
}
