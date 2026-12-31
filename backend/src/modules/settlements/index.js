import { requireRole } from '../../core/auth.js';
import { requireScope } from '../../core/rbac.js';
import { bad } from '../../core/http.js';
import { today } from '../../core/util.js';

export const name = 'settlements';
/**
 * 정산 = 월 × 업체 단위 집계
 *  정산 대상: completed, 또는 confirmed 이면서 수업일 경과, 또는 cancelled 중 위약금(retained) 발생 건
 *  payout = 결제액(또는 위약금) − 플랫폼 수수료   (PG 수수료 반영은 결제 연동 시 추가)
 */
export function computeSettlements(db, { studioId, month } = {}) {
  const t = today(); const rows = new Map();
  for (const b of db.col('bookings')) {
    if (studioId && b.studioId !== studioId) continue;
    const m = b.date.slice(0, 7); if (month && m !== month) continue;
    const earned = b.status === 'completed' || b.status === 'no_show' || (b.status === 'confirmed' && b.date < t) || (b.status === 'cancelled' && (b.retainedKRW || 0) > 0);
    const pending = (b.status === 'confirmed' && b.date >= t) || b.status === 'requested';
    const key = `${b.studioId}|${m}`;
    const r = rows.get(key) || { studioId: b.studioId, month: m, bookings: 0, grossKRW: 0, commissionKRW: 0, payoutKRW: 0, upcomingKRW: 0 };
    if (earned) { r.bookings++; const g = b.status === 'cancelled' ? b.retainedKRW : b.totalKRW; r.grossKRW += g; r.commissionKRW += b.commissionKRW; r.payoutKRW += b.payoutKRW; }
    if (pending) r.upcomingKRW += b.payoutKRW;
    rows.set(key, r);
  }
  return [...rows.values()].map((r) => {
    const rec = db.find('settlements', (s) => s.studioId === r.studioId && s.month === r.month);
    const s = db.get('studios', r.studioId);
    return { ...r, studioName: s?.name || r.studioId, status: rec?.status || (r.month < t.slice(0, 7) ? 'due' : 'open'), paidAt: rec?.paidAt || null, paidKRW: rec?.paidKRW || 0 };
  }).sort((a, b) => b.month.localeCompare(a.month) || a.studioName.localeCompare(b.studioName));
}

export function register(r, ctx) {
  const { db } = ctx;
  r.get('/api/studios/:id/settlements', requireScope('settlement.view'), (req) => computeSettlements(db, { studioId: req.params.id }));
  r.get('/api/admin/settlements', requireRole('admin'), (req) => computeSettlements(db, { month: req.query.month }));
  r.post('/api/admin/settlements/:studioId/:month/paid', requireRole('admin'), (req) => {
    const row = computeSettlements(db, { studioId: req.params.studioId, month: req.params.month })[0];
    if (!row || !row.payoutKRW) throw bad('nothing_to_pay');
    const ex = db.find('settlements', (s) => s.studioId === row.studioId && s.month === row.month);
    const rec = { studioId: row.studioId, month: row.month, status: 'paid', paidAt: new Date().toISOString(), paidKRW: row.payoutKRW, paidBy: req.user.id, memo: req.body.memo || '' };
    return ex ? db.update('settlements', ex.id, rec) : db.insert('settlements', rec);
  });
}
