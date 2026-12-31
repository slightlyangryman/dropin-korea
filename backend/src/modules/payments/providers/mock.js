/** 테스트 결제 — 실제 돈이 오가지 않음 */
export const mock = () => ({
  name: 'mock',
  async authorize(b) { return { provider: 'mock', status: 'authorized', ref: 'mock_' + b.code, amountKRW: b.totalKRW }; },
  async capture(b) { return { ...b.payment, status: 'paid', paidAt: new Date().toISOString() }; },
  async void(b) { return { ...b.payment, status: 'voided' }; },
  async refund(b, amountKRW) { return { ...b.payment, status: amountKRW >= b.totalKRW ? 'refunded' : 'partially_refunded', refundKRW: amountKRW, refundedAt: new Date().toISOString() }; }
});
