import { get } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, $$, on, krw, usd, fmtDate, fmtDT, sportName, studioName, todayKST, addDays } from '../core/dom.js';
import { navigate } from '../core/router.js';
import { cover, modeBadge } from '../components/studio-card.js';
import { createMap } from '../features/map/index.js';
import { postPlaceholder, loadEmbed, socialLinks } from '../features/social/embed.js';

export default async function studio(root, { id }) {
  let s;
  try { s = await get(`/api/studios/${id}`); } catch { root.innerHTML = `<div class="container page empty"><div class="icon">🤷</div><p>${esc(t('studio.notFound'))}</p><a class="btn" href="#/explore">${esc(t('nav.explore'))}</a></div>`; return; }
  const name = studioName(s); const photos = s.photos || [];
  const days = [...new Set(s.slots.map((x) => x.date))];
  const sel = { date: days[0] || todayKST(), slot: null };
  const hourOpts = Array.from({ length: 31 }, (_, i) => { const m = 360 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`; });
  const se = s.seller || {};
  const amen = (s.amenities || []).map((a) => `<span class="badge">${esc(t('amenity.' + a) === 'amenity.' + a ? a : t('amenity.' + a))}</span>`).join('');
  const canManage = s.myScopes?.length;

  root.innerHTML = `<div class="container page page--studio">
    <nav class="subtle"><a href="#/explore">${esc(t('nav.explore'))}</a> › ${esc(sportName(s.sport))}</nav>
    <div class="row row--between mt-2"><div><h1 class="mb-0">${esc(name)}</h1><div class="row mt-2">${modeBadge(s.bookingMode)}<span class="muted">${esc(sportName(s.sport))} · ${esc(s.district)}, ${esc(s.city)}</span>${s.sample ? `<span class="badge badge--warn">${esc(t('common.sample'))}</span>` : ''}</div></div>
      ${canManage ? `<a class="btn btn--ghost btn--sm" href="#/${store.isAdmin ? 'admin/studio' : 'partner/studio'}/${esc(s.id)}">✏️ ${esc(t('studio.manage'))}</a>` : ''}</div>
    <div class="gallery ${photos.length > 1 ? '' : 'gallery--single'} mt-4">${photos.length ? photos.slice(0, 5).map((p) => cover(s, true, p.url)).join('') : cover(s, true)}</div>
    <div class="detail">
      <div>
        <section class="section stack">
          <div class="facts">${s.durationMin ? `<span class="badge">⏱ ${s.durationMin} ${esc(t('common.min'))}</span>` : ''}<span class="badge">🗣 ${(s.languages || []).map((l) => l.toUpperCase()).join(' · ')}</span>${s.hours ? `<span class="badge">🕘 ${esc(s.hours)}</span>` : ''}${amen}</div>
          ${s.description ? `<p>${esc(s.description)}</p>` : ''}
          ${s.bookingMode === 'request' ? `<div class="alert">🤝 ${esc(t('studio.requestExplain', { h: store.state.config?.requestConfirmHours || 12 }))}</div>` : ''}
        </section>
        <section class="section" id="schedule"><h2>${esc(s.bookingMode === 'instant' ? t('studio.chooseClass') : t('studio.chooseTime'))}</h2><div data-picker></div></section>
        ${(s.notices || []).length ? `<section class="section stack"><h2>${esc(t('studio.notices'))}</h2>${s.notices.map((n) => `<div class="card card--pad"><b>${n.pinned ? '📌 ' : ''}${esc(n.title)}</b><p class="muted mb-0">${esc(n.body)}</p><span class="subtle">${esc(fmtDT(n.createdAt))}</span></div>`).join('')}</section>` : ''}
        ${(s.posts || []).length || Object.keys(s.social || {}).length ? `<section class="section stack"><h2>${esc(t('studio.social'))}</h2><div class="row">${socialLinks(s.social)}</div><div class="grid grid-2">${(s.posts || []).map(postPlaceholder).join('')}</div></section>` : ''}
        <section class="section stack"><h2>${esc(t('studio.location'))}</h2><p class="muted">${esc(s.address)}</p>
          <div class="card" style="height:280px;overflow:hidden"><div class="map" data-map></div></div>
          <div class="row"><a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://map.naver.com/p/search/${encodeURIComponent(s.nameKo || s.name)}">NAVER Map ↗</a>
            <a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://map.kakao.com/link/map/${encodeURIComponent(s.nameKo || s.name)},${s.lat},${s.lng}">Kakao Map ↗</a>
            <a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}">Google Maps ↗</a></div>
          <p class="hint">${esc(t('studio.mapTip'))}</p></section>
        <section class="section stack"><h2>${esc(t('studio.policies'))}</h2>
          ${s.whatToBring ? `<p><b>${esc(t('studio.bring'))}:</b> ${esc(s.whatToBring)}</p>` : ''}${s.policyNote ? `<p>${esc(s.policyNote)}</p>` : ''}
          <ul class="muted">${(store.state.config?.refundRules || []).map((r, i, a) => `<li>${esc(r.hoursBefore ? t('refund.rule', { h: r.hoursBefore, p: Math.round(r.rate * 100) }) : t('refund.ruleLast', { p: Math.round(r.rate * 100) }))}</li>`).join('')}</ul>
          <p class="subtle"><a href="#/legal/refund">${esc(t('legal.refund'))}</a> · <a href="#/legal/safety">${esc(t('legal.safety'))}</a></p></section>
        <section class="section seller"><h2>${esc(t('studio.seller'))}</h2>
          <dl><dt>${esc(t('biz.name'))}</dt><dd>${esc(se.bizName || '—')}</dd><dt>${esc(t('biz.ceo'))}</dt><dd>${esc(se.owner || '—')}</dd><dt>${esc(t('biz.brn'))}</dt><dd>${esc(se.brn || '—')}</dd>
          <dt>${esc(t('biz.address'))}</dt><dd>${esc(se.address || s.address)}</dd><dt>${esc(t('biz.contact'))}</dt><dd>${esc(se.phone || s.phone || '—')}</dd>${se.ecommerceRegNo ? `<dt>${esc(t('biz.ecom'))}</dt><dd>${esc(se.ecommerceRegNo)}</dd>` : ''}</dl>
          <p class="intermediary mt-4">${esc(t('legal.intermediaryShort'))}</p></section>
      </div>
      <aside class="book-box card card--pad stack" aria-label="${esc(t('studio.book'))}">
        <div><span class="price" style="font-size:1.5rem">${krw(s.priceKRW)}</span> <span class="subtle">${usd(s.priceKRW)} · ${esc(t('studio.perPerson'))}</span></div>
        <div data-sel class="muted">${esc(t('studio.pickFirst'))}</div>
        <button class="btn btn--accent btn--lg btn--block" data-book disabled>${esc(s.bookingMode === 'instant' ? t('studio.bookNow') : t('studio.requestNow'))}</button>
        <p class="hint mb-0">${esc(s.bookingMode === 'instant' ? t('studio.instantNote') : t('studio.requestNote'))}</p>
      </aside>
    </div></div>
    <div class="mobile-cta"><div><span class="price">${krw(s.priceKRW)}</span><br><span class="subtle" data-sel-m>${esc(t('studio.pickFirst'))}</span></div><button class="btn btn--accent" data-book disabled>${esc(s.bookingMode === 'instant' ? t('studio.bookNow') : t('studio.requestNow'))}</button></div>`;

  const picker = $('[data-picker]', root);
  function drawPicker() {
    if (s.bookingMode === 'instant') {
      if (!days.length) { picker.innerHTML = `<div class="empty"><p>${esc(t('studio.noSlots'))}</p></div>`; return; }
      const slots = s.slots.filter((x) => x.date === sel.date);
      picker.innerHTML = `<div class="days" role="group" aria-label="${esc(t('common.date'))}">${days.map((d) => `<button class="day" data-day="${d}" aria-pressed="${d === sel.date}"><small>${esc(fmtDate(d, { weekday: 'short' }))}</small><b>${d.slice(8)}</b></button>`).join('')}</div>
        <div class="slots">${slots.map((x) => { const past = new Date(`${x.date}T${x.time}:00+09:00`) < new Date(); const dis = past || x.remaining < 1; return `<button class="slot" data-slot="${x.id}" aria-pressed="${sel.slot?.id === x.id}" ${dis ? 'disabled' : ''}><b>${esc(x.time)}</b><small>${esc(dis ? (past ? t('studio.past') : t('studio.full')) : t('studio.spots', { n: x.remaining }))}</small></button>`; }).join('')}</div>`;
    } else {
      picker.innerHTML = `<div class="form-grid"><label class="field"><span>${esc(t('common.date'))}</span><input class="input" type="date" data-rdate min="${todayKST()}" max="${addDays(todayKST(), 60)}" value="${sel.date}"></label>
        <label class="field"><span>${esc(t('studio.preferredTime'))}</span><select class="input" data-rtime><option value="">—</option>${hourOpts.map((h) => `<option ${sel.time === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label></div>`;
    }
  }
  function updateCta() {
    const ok = s.bookingMode === 'instant' ? !!sel.slot : !!(sel.date && sel.time);
    const label = ok ? `${fmtDate(sel.slot?.date || sel.date)} · ${sel.slot?.time || sel.time}` : t('studio.pickFirst');
    $$('[data-book]', root).forEach((b) => (b.disabled = !ok)); $('[data-sel]', root).textContent = label; $('[data-sel-m]', root).textContent = label;
  }
  on(picker, 'click', '[data-day]', (e, b) => { sel.date = b.dataset.day; sel.slot = null; drawPicker(); updateCta(); });
  on(picker, 'click', '[data-slot]', (e, b) => { sel.slot = s.slots.find((x) => x.id === b.dataset.slot); drawPicker(); updateCta(); });
  on(picker, 'change', '[data-rdate],[data-rtime]', () => { sel.date = $('[data-rdate]', picker).value; sel.time = $('[data-rtime]', picker).value; updateCta(); });
  on(root, 'click', '[data-book]', () => navigate(`/checkout/${s.id}?` + (sel.slot ? `slot=${sel.slot.id}` : `date=${sel.date}&time=${sel.time}`)));
  on(root, 'click', '[data-load-embed]', (e, b) => loadEmbed(b.closest('[data-embed]')));
  drawPicker(); updateCta();

  const map = await createMap($('[data-map]', root), { center: [s.lat, s.lng], zoom: 15 });
  if (map) { map.setMarkers([s]); map.setActive(s.id); map.focus(s.id, 15); }
  return () => map?.destroy();
}
