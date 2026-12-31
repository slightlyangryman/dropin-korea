/**
 * 결제 모듈 — provider 교체형
 *  ctx.payments.authorize(booking) / capture(booking) / refund(booking, amount) / void(booking)
 *  실제 연동 시 providers/paypal.js, providers/toss.js 등을 같은 인터페이스로 추가
 *  ⚠ 결제 비밀키는 서버 .env 에만 — 프론트/저장소에 절대 커밋 금지
 */
import { mock } from './providers/mock.js';
const PROVIDERS = { mock };

export const name = 'payments';
export const publicConfig = (ctx) => ({ payments: { provider: ctx.cfg.paymentProvider, testMode: ctx.cfg.paymentProvider === 'mock' } });

export function register(r, ctx) {
  const p = PROVIDERS[ctx.cfg.paymentProvider];
  if (!p) throw new Error(`Unknown PAYMENT_PROVIDER: ${ctx.cfg.paymentProvider}`);
  ctx.payments = p(ctx);
}
