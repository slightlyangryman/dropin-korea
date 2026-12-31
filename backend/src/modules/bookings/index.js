import crypto from 'node:crypto';
import { requireAuth } from '../../core/auth.js';
import { requireScope, can } from '../../core/rbac.js';
import { bad, notFound, HttpError } from '../../core/http.js';
import { str, requireFields, isEmail, classStart } from '../../core/util.js';
import { bookedCount } from '../studios/index.js';
import { refundQuote } from './refund.js';

export const name = 'bookings';
/**
 * 예약 상태
 *  instant : (결제) → confirmed → completed | no_show | cancelled
 *  request : requested(결제 승인만) → confirmed(결제 확정) | declined(승인 취소) → completed …
 */
const TRANSITIONS = {
  requested: ['confirmed', 'declined', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  completed: [], no_show: [], declined: [], cancelled: []
};
const REQUIRED_CONSENTS = ['terms', 'refund', 'waiver', 'privacy', 'thirdParty'];

export function register(r, ctx) {
  const { db, cfg } = ctx;
  const pay = () => ctx.payments || null;

  r.post('/api/bookings', requireAuth, async (req) => {
    const b = req.body;
    requireFields(b, ['studioId', 'name', 'email']);
    const s = db.get('studios', b.studioId);
    if (!s || s.status !== 'active') throw notFound('studio');
    if (!isEmail(b.email)) throw bad('invalid_email');
    const missing = REQUIRED_CONSENTS.filter((k) => !b.consents?.[k]);
    if (missing.length) throw bad('consent_required', 'Required agreements missing', { missing });
    const guests = Math.max(1, Math.min(4, Number(b.guests) || 1));

    let date, time, slotId = null, unit = s.priceKRW;
    if (s.bookingMode === 'instant') {
      const sl = db.get('slots', b.slotId);
      if (!sl || sl.studioId !== s.id || sl.closed) throw bad('invalid_slot', 'Please choose a class time');
      if (sl.capacity - bookedCount(db, sl.id) < guests) throw new HttpError(409, 'sold_out', 'Not enough spots left');
      ({ date, time } = sl); slotId = sl.id; unit = sl.priceKRW ?? s.priceKRW;
    } else {
      requireFields(b, ['date', 'time']);
      date = String(b.date); time = String(b.time);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw bad('invalid_datetime');
    }
    if (classStart(date, time) < new Date()) throw bad('past_time', 'That time has already passed');

    const totalKRW = unit * guests;
    const commissionKRW = Math.round(totalKRW * cfg.commissionRate);
    const booking = {
      code: 'DK-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
      userId: req.user.id, studioId: s.id, slotId, date, time, guests, mode: s.bookingMode,
      unitKRW: unit, totalKRW, commissionRate: cfg.commissionRate, commissionKRW, payoutKRW: totalKRW - commissionKRW,
      status: s.bookingMode === 'instant' ? 'confirmed' : 'requested',
      contact: { name: str(b.name, 60), email: b.email.toLowerCase(), phone: str(b.phone, 30), country: str(b.country, 2).toUpperCase() },
      note: str(b.note, 500),
      consents: { ...Object.fromEntries(REQUIRED_CONSENTS.map((k) => [k, true])), marketing: !!b.consents.marketing, at: new Date().toISOString(), docsVersion: '2027-01' },
      confirmBy: s.bookingMode === 'request' ? new Date(Date.now() + cfg.requestConfirmHours * 36e5).toISOString() : null,
      history: [{ status: s.bookingMode === 'instant' ? 'confirmed' : 'requested', at: new Date().toISOString(), by: req.user.id }]
    };
    if (pay()) {
      booking.payment = await pay().authorize(booking);
      if (booking.status === 'confirmed') booking.payment = await pay().capture(booking);
    } else booking.payment = { provider: 'none', status: 'unpaid' };
    return db.insert('bookings', booking);
  });

  const withStudio = (b) => { const s = db.get('studios', b.studioId); return { ...b, studio: s && { id: s.id, name: s.name, nameKo: s.nameKo, sport: s.sport, address: s.address, phone: s.phone, lat: s.lat, lng: s.lng } }; };

  r.get('/api/bookings/me', requireAuth, (req) =>
    db.list('bookings', (b) => b.userId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => ({ ...withStudio(b), refund: ['requested', 'confirmed'].includes(b.status) ? refundQuote(b, cfg.refundRules) : null })));

  // 고객 취소 (환불 규정 자동 적용)
  r.post('/api/bookings/:id/cancel', requireAuth, async (req) => {
    const b = db.get('bookings', req.params.id);
    if (!b || (b.userId !== req.user.id && req.user.role !== 'admin')) throw notFound('booking');
    if (!['requested', 'confirmed'].includes(b.status)) throw bad('not_cancellable');
    const q = b.status === 'requested' ? { rate: 1, refundKRW: b.totalKRW } : refundQuote(b, cfg.refundRules);
    let payment = b.payment;
    if (pay()) payment = b.status === 'requested' ? await pay().void(b) : await pay().refund(b, q.refundKRW);
    const retained = b.totalKRW - q.refundKRW; const commissionKRW = Math.round(retained * b.commissionRate);
    return db.update('bookings', b.id, { status: 'cancelled', payment, refundKRW: q.refundKRW, retainedKRW: retained, commissionKRW, payoutKRW: retained - commissionKRW, history: [...b.history, { status: 'cancelled', at: new Date().toISOString(), by: req.user.id, refundRate: q.rate }] });
  });

  // 업체/관리자: 예약자 현황
  r.get('/api/studios/:id/bookings', requireScope('bookings.manage'), (req) =>
    db.list('bookings', (b) => b.studioId === req.params.id && (!req.query.status || b.status === req.query.status))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));

  // 업체/관리자: 상태 변경 (확정·거절·완료·노쇼)
  r.patch('/api/bookings/:id/status', requireAuth, async (req) => {
    const b = db.get('bookings', req.params.id); if (!b) throw notFound('booking');
    if (!can(req.user, 'bookings.manage', b.studioId, db)) throw new HttpError(403, 'forbidden');
    const next = req.body.status;
    if (!TRANSITIONS[b.status]?.includes(next)) throw bad('invalid_transition', `${b.status} → ${next} 불가`);
    let payment = b.payment; const extra = {};
    if (pay()) {
      if (next === 'confirmed' && b.status === 'requested') payment = await pay().capture(b);
      if (next === 'declined') payment = await pay().void(b);
      if (next === 'cancelled') { payment = await pay().refund(b, b.totalKRW); Object.assign(extra, { refundKRW: b.totalKRW, retainedKRW: 0, commissionKRW: 0, payoutKRW: 0 }); }
    }
    return db.update('bookings', b.id, { status: next, payment, ...extra, partnerNote: str(req.body.note, 300) || b.partnerNote, history: [...b.history, { status: next, at: new Date().toISOString(), by: req.user.id }] });
  });

  r.get('/api/bookings/:id/refund-quote', requireAuth, (req) => {
    const b = db.get('bookings', req.params.id);
    if (!b || (b.userId !== req.user.id && req.user.role !== 'admin')) throw notFound('booking');
    return b.status === 'requested' ? { rate: 1, refundKRW: b.totalKRW } : refundQuote(b, cfg.refundRules);
  });
}
