import { get, post } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, $$, krw, usd, fmtDate, studioName, sportName, errMsg, toast } from '../core/dom.js';

/** 결제 전 최종 확인 화면 (전자상거래법상 청약 내용 확인 절차) + 필수 동의 */
const COUNTRIES = ['US', 'GB', 'CA', 'AU', 'JP', 'CN', 'TW', 'HK', 'SG', 'DE', 'FR', 'VN', 'TH', 'PH', 'ID', 'MY', 'IN', 'KR', 'OTHER'];
const CONSENTS = [
  { k: 'terms', doc: 'terms' }, { k: 'refund', doc: 'refund' }, { k: 'waiver', doc: 'safety' },
  { k: 'privacy', doc: 'privacy' }, { k: 'thirdParty', doc: null }, { k: 'marketing', doc: null, optional: true }
];

export default async function checkout(root, { id }, q) {
  const s = await get(`/api/studios/${id}`); const u = store.state.user;
  const slot = q.slot ? s.slots.find((x) => x.id === q.slot) : null;
  const date = slot?.date || q.date; const time = slot?.time || q.time;
  const unit = slot?.priceKRW ?? s.priceKRW; const maxG = Math.min(4, slot ? slot.remaining : 4);
  if (!date || !time || (s.bookingMode === 'instant' && !slot)) { root.innerHTML = `<div class="container page"><div class="alert alert--warn">${esc(t('checkout.pickAgain'))}</div><a class="btn mt-4" href="#/studio/${esc(id)}">← ${esc(t('common.back'))}</a></div>`; return; }
  const req = s.bookingMode === 'request';
  const pay = store.state.config?.payments || {};

  root.innerHTML = `<div class="container page">
    <ol class="steps"><li class="done">${esc(t('checkout.step1'))}</li><li aria-current="step">${esc(t('checkout.step2'))}</li><li>${esc(t('checkout.step3'))}</li></ol>
    <div class="checkout"><form class="stack-lg" data-f novalidate>
      <section class="card card--pad stack"><h2>${esc(t('checkout.contact'))}</h2>
        <div class="form-grid"><label class="field"><span>${esc(t('checkout.name'))} *</span><input class="input" name="name" required value="${esc(u.name || '')}" autocomplete="name"></label>
          <label class="field"><span>${esc(t('checkout.email'))} *</span><input class="input" type="email" name="email" required value="${esc(u.email || '')}" autocomplete="email"></label>
          <label class="field"><span>${esc(t('checkout.phone'))}</span><input class="input" type="tel" name="phone" value="${esc(u.phone || '')}" autocomplete="tel" placeholder="+1 …"></label>
          <label class="field"><span>${esc(t('checkout.country'))}</span><select class="input" name="country">${COUNTRIES.map((c) => `<option ${c === (u.country || '') ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
          <label class="field"><span>${esc(t('checkout.guests'))}</span><select class="input" name="guests">${Array.from({ length: maxG }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label></div>
        <label class="field"><span>${esc(t('checkout.note'))}</span><textarea class="input" name="note" maxlength="500" placeholder="${esc(t('checkout.notePh'))}"></textarea></label></section>
      <section class="card card--pad stack"><h2>${esc(t('checkout.agreements'))}</h2>
        <label class="check check--all"><input type="checkbox" data-all> <span>${esc(t('checkout.agreeAll'))}</span></label>
        ${CONSENTS.map((c) => `<label class="check"><input type="checkbox" name="c_${c.k}" ${c.optional ? '' : 'required'}> <span>${c.optional ? `<span class="subtle">[${esc(t('common.optional'))}]</span>` : `<b>[${esc(t('common.required'))}]</b>`} ${esc(t('consent.' + c.k, { studio: studioName(s) }))} ${c.doc ? `<a href="#/legal/${c.doc}" target="_blank">${esc(t('common.view'))}</a>` : ''}</span></label>`).join('')}
        <details class="subtle"><summary>${esc(t('consent.thirdPartyDetail'))}</summary><p>${esc(t('consent.thirdPartyBody', { studio: studioName(s) }))}</p></details></section>
      <section class="card card--pad stack"><h2>${esc(t('checkout.payment'))}</h2>
        ${pay.testMode ? `<div class="alert alert--warn">🧪 ${esc(t('checkout.testMode'))}</div>` : ''}
        <div data-payment-slot class="muted">${esc(t('checkout.paymentSlot', { p: pay.provider || '—' }))}</div></section>
      <div data-err class="error-text" role="alert"></div>
      <button class="btn btn--accent btn--lg btn--block" data-submit>${esc(req ? t('checkout.submitRequest') : t('checkout.submitPay'))} · <span data-total></span></button>
      <p class="hint">${esc(t('checkout.finalNote'))}</p>
    </form>
    <aside class="card card--pad summary stack book-box"><h3>${esc(studioName(s))}</h3><p class="subtle mb-0">${esc(sportName(s.sport))} · ${esc(s.district)}</p>
      <dl><dt>${esc(t('common.date'))}</dt><dd>${esc(fmtDate(date))}</dd><dt>${esc(t('common.time'))}</dt><dd>${esc(time)} KST</dd>
        <dt>${esc(t('checkout.type'))}</dt><dd>${esc(t('mode.' + s.bookingMode))}</dd><dt>${esc(t('checkout.unit'))}</dt><dd>${krw(unit)}</dd><dt>${esc(t('checkout.guests'))}</dt><dd data-g>1</dd>
        <dt class="total">${esc(t('booking.total'))}</dt><dd class="total" data-total2></dd></dl>
      <p class="subtle mb-0" data-usd></p>
      ${req ? `<div class="alert">${esc(t('checkout.requestInfo', { h: store.state.config?.requestConfirmHours || 12 }))}</div>` : ''}
      <p class="hint mb-0">${esc(t('legal.intermediaryShort'))}</p></aside></div></div>`;

  const f = $('[data-f]', root);
  const upd = () => { const g = Number(f.guests.value); const tot = unit * g; $('[data-g]', root).textContent = g; $('[data-total]', root).textContent = krw(tot); $('[data-total2]', root).textContent = krw(tot); $('[data-usd]', root).textContent = usd(tot) + ' · ' + t('checkout.fxNote'); };
  f.guests.onchange = upd; upd();
  const boxes = $$('input[name^="c_"]', f);
  $('[data-all]', f).onchange = (e) => boxes.forEach((b) => (b.checked = e.target.checked));
  boxes.forEach((b) => (b.onchange = () => ($('[data-all]', f).checked = boxes.every((x) => x.checked))));

  f.onsubmit = async (e) => {
    e.preventDefault(); const err = $('[data-err]', root); err.textContent = '';
    const missing = boxes.filter((b) => b.required && !b.checked);
    if (!f.name.value.trim() || !f.email.checkValidity()) { err.textContent = t('checkout.errContact'); return; }
    if (missing.length) { err.textContent = t('checkout.errConsent'); missing[0].focus(); return; }
    const d = Object.fromEntries(new FormData(f)); const btn = $('[data-submit]', root); btn.disabled = true;
    try {
      const b = await post('/api/bookings', { studioId: s.id, slotId: slot?.id, date, time, guests: Number(d.guests), name: d.name, email: d.email, phone: d.phone, country: d.country === 'OTHER' ? '' : d.country, note: d.note,
        consents: Object.fromEntries(CONSENTS.map((c) => [c.k, !!d['c_' + c.k]])) });
      done(b);
    } catch (er) { err.textContent = errMsg(er); btn.disabled = false; toast(errMsg(er), 'error'); }
  };

  function done(b) {
    root.innerHTML = `<div class="container page" style="max-width:640px"><ol class="steps"><li class="done">${esc(t('checkout.step1'))}</li><li class="done">${esc(t('checkout.step2'))}</li><li class="done" aria-current="step">${esc(t('checkout.step3'))}</li></ol>
      <div class="card card--pad stack" style="text-align:center"><div style="font-size:3rem">${b.status === 'confirmed' ? '🎉' : '📨'}</div>
      <h1>${esc(b.status === 'confirmed' ? t('checkout.doneConfirmed') : t('checkout.doneRequested'))}</h1>
      <p class="muted">${esc(b.status === 'confirmed' ? t('checkout.doneConfirmedD') : t('checkout.doneRequestedD', { h: store.state.config?.requestConfirmHours || 12 }))}</p>
      <p><span class="badge badge--brand" style="font-size:1rem">${esc(b.code)}</span></p>
      <p>${esc(studioName(s))} · ${esc(fmtDate(b.date))} ${esc(b.time)} · ${b.guests}× · <b>${krw(b.totalKRW)}</b></p>
      <div class="row" style="justify-content:center"><a class="btn" href="#/me/bookings">${esc(t('nav.myBookings'))}</a><a class="btn btn--ghost" href="#/explore">${esc(t('nav.explore'))}</a></div></div></div>`;
  }
}
