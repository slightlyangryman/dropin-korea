import { requireRole, requireAuth } from '../../core/auth.js';
import { requireScope, scopesFor } from '../../core/rbac.js';
import { bad, notFound, HttpError } from '../../core/http.js';
import { pick, str, requireFields, today, addDays, httpUrl } from '../../core/util.js';

export const name = 'studios';
export const publicConfig = (ctx) => ({
  map: { provider: ctx.cfg.mapProvider, googleMapsApiKey: ctx.cfg.googleMapsApiKey, googleMapId: ctx.cfg.googleMapId }
});

/** scope별 수정 가능한 필드 — 여기만 바꾸면 권한 범위 조정 */
const FIELD_SCOPES = {
  'studio.profile': ['name', 'nameKo', 'description', 'phone', 'hours', 'address', 'city', 'district', 'lat', 'lng', 'languages', 'amenities', 'social', 'whatToBring', 'policyNote'],
  'studio.pricing': ['priceKRW', 'durationMin']
};
const ADMIN_ONLY = ['sport', 'bookingMode', 'status', 'seller', 'sample', 'featured'];

const ACTIVE_BOOKING = ['requested', 'confirmed', 'completed'];
export function bookedCount(db, slotId) {
  return db.list('bookings', (b) => b.slotId === slotId && ACTIVE_BOOKING.includes(b.status)).reduce((n, b) => n + (b.guests || 1), 0);
}

function sanitize(field, v) {
  switch (field) {
    case 'priceKRW': case 'durationMin': { const n = Math.round(Number(v)); if (!(n >= 0 && n < 10_000_000)) throw bad('invalid_' + field); return n; }
    case 'lat': case 'lng': { const n = Number(v); if (!isFinite(n)) throw bad('invalid_' + field); return n; }
    case 'languages': case 'amenities': return (Array.isArray(v) ? v : String(v).split(',')).map((x) => str(x, 30)).filter(Boolean).slice(0, 20);
    case 'social': {
      const o = {}; for (const k of ['instagram', 'facebook', 'x', 'naver', 'website', 'kakao']) if (v?.[k]) { const u = httpUrl(v[k]); if (!u) throw bad('invalid_url', `${k} URL이 올바르지 않습니다`); o[k] = u; }
      return o;
    }
    case 'bookingMode': if (!['instant', 'request'].includes(v)) throw bad('invalid_bookingMode'); return v;
    case 'status': if (!['active', 'draft', 'hidden'].includes(v)) throw bad('invalid_status'); return v;
    case 'seller': return pick(v || {}, ['bizName', 'owner', 'brn', 'phone', 'address', 'email', 'ecommerceRegNo']);
    case 'sample': case 'featured': return !!v;
    default: return str(v, field === 'description' || field === 'policyNote' ? 3000 : 200);
  }
}

const card = (s) => pick(s, ['id', 'name', 'nameKo', 'sport', 'city', 'district', 'lat', 'lng', 'priceKRW', 'durationMin', 'bookingMode', 'languages', 'amenities', 'status', 'sample', 'featured']);

export function register(r, ctx) {
  const { db } = ctx;
  const visible = (s, user) => s.status === 'active' || (user && scopesFor(user, s.id, db).length);

  r.get('/api/sports', () => db.col('sports'));

  r.get('/api/studios', (req) => {
    const { sport, q, city, mode } = req.query;
    const term = (q || '').toLowerCase();
    return db.list('studios', (s) => s.status === 'active'
      && (!sport || s.sport === sport) && (!city || s.city === city) && (!mode || s.bookingMode === mode)
      && (!term || [s.name, s.nameKo, s.district, s.city].join(' ').toLowerCase().includes(term)))
      .map((s) => ({ ...card(s), cover: s.photos?.[0]?.url || '' }));
  });

  r.get('/api/studios/:id', (req) => {
    const s = db.get('studios', req.params.id);
    if (!s || !visible(s, req.user)) throw notFound('studio');
    const from = req.query.from || today(); const to = addDays(from, 13);
    const slots = db.list('slots', (x) => x.studioId === s.id && x.date >= today() && x.date >= from && x.date <= to)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .map((x) => ({ ...x, remaining: Math.max(0, x.capacity - bookedCount(db, x.id)), priceKRW: x.priceKRW ?? s.priceKRW }));
    return { ...s, slots, myScopes: scopesFor(req.user, s.id, db) };
  });

  // 관리자: 업체 등록·삭제
  r.post('/api/studios', requireRole('admin'), (req) => {
    requireFields(req.body, ['name', 'sport', 'city']);
    const base = { name: '', nameKo: '', sport: '', city: '', district: '', address: '', lat: 37.5665, lng: 126.978, priceKRW: 20000, durationMin: 60, bookingMode: 'request', languages: ['ko'], amenities: [], status: 'draft', photos: [], social: {}, posts: [], notices: [], seller: {}, phone: '', hours: '', description: '' };
    for (const f of [...Object.values(FIELD_SCOPES).flat(), ...ADMIN_ONLY]) if (req.body[f] !== undefined) base[f] = sanitize(f, req.body[f]);
    return db.insert('studios', base);
  });
  r.delete('/api/studios/:id', requireRole('admin'), (req) => {
    if (!db.remove('studios', req.params.id)) throw notFound('studio');
    db.list('slots', (x) => x.studioId === req.params.id).forEach((x) => db.remove('slots', x.id));
    db.list('grants', (x) => x.studioId === req.params.id).forEach((x) => db.remove('grants', x.id));
    return { ok: true };
  });

  // 업체 수정 — 관리자 또는 권한 받은 사업자 (scope별 필드만)
  r.patch('/api/studios/:id', requireAuth, (req) => {
    const s = db.get('studios', req.params.id); if (!s) throw notFound('studio');
    const scopes = scopesFor(req.user, s.id, db);
    if (!scopes.length) throw new HttpError(403, 'forbidden', 'No permission for this studio');
    const isAdmin = req.user.role === 'admin'; const patch = {}; const denied = [];
    for (const [f, v] of Object.entries(req.body)) {
      const allowed = isAdmin || Object.entries(FIELD_SCOPES).some(([sc, fields]) => fields.includes(f) && scopes.includes(sc));
      if (!allowed || (!isAdmin && ADMIN_ONLY.includes(f))) { denied.push(f); continue; }
      if ([...Object.values(FIELD_SCOPES).flat(), ...ADMIN_ONLY].includes(f)) patch[f] = sanitize(f, v);
    }
    if (denied.length) throw bad('forbidden_fields', `권한 없는 항목: ${denied.join(', ')}`, { denied });
    return db.update('studios', s.id, { ...patch, updatedBy: req.user.id });
  });

  /* ───── 일정(슬롯) ───── */
  r.post('/api/studios/:id/slots', requireScope('studio.schedule'), (req) => {
    const s = db.get('studios', req.params.id); if (!s) throw notFound('studio');
    const dates = req.body.dates || [req.body.date]; const times = req.body.times || [req.body.time];
    if (!dates[0] || !times[0]) throw bad('missing_fields', 'date(s), time(s) required');
    const capacity = Math.max(1, Math.min(200, Number(req.body.capacity) || 8));
    const created = [];
    for (const date of dates) for (const time of times) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw bad('invalid_datetime');
      if (db.find('slots', (x) => x.studioId === s.id && x.date === date && x.time === time)) continue;
      created.push(db.insert('slots', { studioId: s.id, date, time, capacity, title: str(req.body.title, 80), priceKRW: req.body.priceKRW ? Number(req.body.priceKRW) : null }));
    }
    return { created: created.length, slots: created };
  });
  r.patch('/api/studios/:id/slots/:slotId', requireScope('studio.schedule'), (req) => {
    const sl = db.get('slots', req.params.slotId); if (!sl || sl.studioId !== req.params.id) throw notFound('slot');
    const p = pick(req.body, ['capacity', 'title', 'priceKRW', 'closed']);
    if (p.capacity !== undefined && Number(p.capacity) < bookedCount(db, sl.id)) throw bad('capacity_below_booked', '이미 예약된 인원보다 적게 줄일 수 없습니다.');
    return db.update('slots', sl.id, p);
  });
  r.delete('/api/studios/:id/slots/:slotId', requireScope('studio.schedule'), (req) => {
    const sl = db.get('slots', req.params.slotId); if (!sl || sl.studioId !== req.params.id) throw notFound('slot');
    if (bookedCount(db, sl.id) > 0) throw bad('slot_has_bookings', '예약이 있는 일정은 삭제할 수 없습니다. 예약을 먼저 처리하세요.');
    db.remove('slots', sl.id); return { ok: true };
  });

  /* ───── 업체 공지 ───── */
  r.post('/api/studios/:id/notices', requireScope('studio.notices'), (req) => {
    const s = db.get('studios', req.params.id); requireFields(req.body, ['title']);
    const n = { id: 'sn_' + Date.now().toString(36), title: str(req.body.title, 120), body: str(req.body.body, 3000), pinned: !!req.body.pinned, createdAt: new Date().toISOString() };
    db.update('studios', s.id, { notices: [n, ...(s.notices || [])] }); return n;
  });
  r.delete('/api/studios/:id/notices/:nid', requireScope('studio.notices'), (req) => {
    const s = db.get('studios', req.params.id);
    db.update('studios', s.id, { notices: (s.notices || []).filter((n) => n.id !== req.params.nid) }); return { ok: true };
  });
}
