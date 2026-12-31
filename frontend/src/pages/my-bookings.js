import { get, post } from '../core/api.js';
import { t } from '../core/i18n.js';
import { esc, on, krw, fmtDate, statusBadge, studioName, sportOf, modal, toast, errMsg, loading } from '../core/dom.js';

export default async function myBookings(root) {
  root.innerHTML = `<div class="container page stack-lg"><h1>${esc(t('nav.myBookings'))}</h1><div data-list>${loading()}</div></div>`;
  const box = root.querySelector('[data-list]');
  async function load() {
    const list = await get('/api/bookings/me');
    box.innerHTML = list.length ? `<div class="stack">${list.map((b) => `<article class="card card--pad row row--between" style="align-items:flex-start">
      <div class="row" style="align-items:flex-start"><div class="cover" style="--c:${sportOf(b.studio?.sport).color};width:72px;aspect-ratio:1;border-radius:12px;font-size:1.6rem">${sportOf(b.studio?.sport).icon}</div>
        <div><b>${esc(b.studio ? studioName(b.studio) : b.studioId)}</b> ${statusBadge(b.status)}<div class="muted">${esc(fmtDate(b.date))} · ${esc(b.time)} KST · ${b.guests}× · ${krw(b.totalKRW)}</div>
        <div class="subtle">${esc(t('booking.code'))} ${esc(b.code)}${b.refundKRW ? ` · ${esc(t('booking.refunded'))} ${krw(b.refundKRW)}` : ''}${b.status === 'requested' ? ` · ${esc(t('booking.awaiting'))}` : ''}</div></div></div>
      <div class="row">${b.studio ? `<a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${b.studio.lat},${b.studio.lng}">${esc(t('booking.directions'))}</a>` : ''}
        ${b.refund ? `<button class="btn btn--danger btn--sm" data-cancel="${b.id}" data-rate="${b.status === 'requested' ? 1 : b.refund.rate}" data-amt="${b.status === 'requested' ? b.totalKRW : b.refund.refundKRW}">${esc(t('booking.cancel'))}</button>` : ''}</div></article>`).join('')}</div>`
      : `<div class="empty"><div class="icon">🗓</div><p>${esc(t('booking.none'))}</p><a class="btn" href="#/explore">${esc(t('nav.explore'))}</a></div>`;
  }
  on(box, 'click', '[data-cancel]', async (e, b) => {
    const r = await modal({ title: t('booking.cancel'), body: `<p>${esc(t('booking.cancelQuote', { p: Math.round(Number(b.dataset.rate) * 100), amt: krw(Number(b.dataset.amt)) }))}</p><p class="subtle"><a href="#/legal/refund" target="_blank">${esc(t('legal.refund'))}</a></p>`,
      actions: [{ label: t('common.back'), value: '', cls: 'btn--ghost' }, { label: t('booking.cancelConfirm'), value: 'ok', cls: 'btn--danger' }] });
    if (r.value !== 'ok') return;
    try { await post(`/api/bookings/${b.dataset.cancel}/cancel`); toast(t('booking.cancelled')); load(); } catch (er) { toast(errMsg(er), 'error'); }
  });
  await load();
}
