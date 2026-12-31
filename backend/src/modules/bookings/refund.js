import { classStart } from '../../core/util.js';
/** 환불율 계산 — cfg.refundRules (시작 N시간 전 이상 → rate) */
export function refundQuote(booking, rules, now = new Date()) {
  const hours = (classStart(booking.date, booking.time) - now) / 36e5;
  const rule = [...rules].sort((a, b) => b.hoursBefore - a.hoursBefore).find((r) => hours >= r.hoursBefore);
  const rate = hours < 0 ? 0 : rule ? rule.rate : 0;
  return { hoursBefore: Math.max(0, Math.round(hours * 10) / 10), rate, refundKRW: Math.round(booking.totalKRW * rate) };
}
