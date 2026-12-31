import { get } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, $$, on, sportName, loading } from '../core/dom.js';
import { navigate } from '../core/router.js';
import { studioCard } from '../components/studio-card.js';
import { createMap } from '../features/map/index.js';

export default async function explore(root, _p, query) {
  const st = { sport: query.sport || '', q: query.q || '', instant: false, english: false, maxPrice: 0, near: null };
  const sports = store.state.config?.sports || [];
  root.innerHTML = `
  <div class="filters"><div class="container stack" style="--gap:8px">
    <div class="row"><label class="sr-only" for="eq">${esc(t('explore.search'))}</label>
      <input id="eq" class="input" style="flex:1;min-width:200px;border-radius:999px" placeholder="${esc(t('explore.search'))}" value="${esc(st.q)}">
      <select class="input" style="width:auto;border-radius:999px" data-price aria-label="${esc(t('explore.maxPrice'))}"><option value="0">${esc(t('explore.anyPrice'))}</option>${[20000, 30000, 40000].map((p) => `<option value="${p}">≤ ₩${p.toLocaleString()}</option>`).join('')}</select>
      <button class="btn btn--ghost btn--sm" type="button" data-near>📍 ${esc(t('explore.near'))}</button></div>
    <div class="chips" role="group" aria-label="${esc(t('explore.sport'))}">
      <button class="chip" data-sport="" aria-pressed="${!st.sport}">${esc(t('common.all'))}</button>
      ${sports.map((s) => `<button class="chip" data-sport="${s.id}" aria-pressed="${st.sport === s.id}">${s.icon} ${esc(sportName(s.id))}</button>`).join('')}
      <button class="chip" data-toggle="instant" aria-pressed="false">⚡ ${esc(t('explore.instantOnly'))}</button>
      <button class="chip" data-toggle="english" aria-pressed="false">🇬🇧 ${esc(t('explore.english'))}</button>
    </div></div></div>
  <div class="container"><div class="explore" data-explore>
    <div><p class="subtle" data-count aria-live="polite"></p><div class="explore__list" data-list>${loading()}</div></div>
    <div class="explore__map"><div class="map" data-map role="region" aria-label="${esc(t('explore.map'))}"></div></div>
  </div></div>
  <button class="btn map-toggle" type="button" data-maptoggle>🗺 ${esc(t('explore.showMap'))}</button>`;

  let all = []; let map = null;
  const list = $('[data-list]', root);
  const dist = (s) => (st.near ? Math.hypot(s.lat - st.near[0], (s.lng - st.near[1]) * Math.cos(st.near[0] * Math.PI / 180)) : 0);
  const filtered = () => all.filter((s) => (!st.sport || s.sport === st.sport) && (!st.instant || s.bookingMode === 'instant') && (!st.english || s.languages?.includes('en')) && (!st.maxPrice || s.priceKRW <= st.maxPrice)
    && (!st.q || [s.name, s.nameKo, s.district, s.city, sportName(s.sport)].join(' ').toLowerCase().includes(st.q.toLowerCase()))).sort((a, b) => dist(a) - dist(b));

  function draw() {
    const items = filtered();
    $('[data-count]', root).textContent = t('explore.count', { n: items.length });
    list.innerHTML = items.length ? items.map(studioCard).join('') : `<div class="empty"><div class="icon">🔍</div><p>${esc(t('explore.empty'))}</p></div>`;
    if (map) { map.setMarkers(items, (id) => { map.setActive(id); const c = $(`[data-card="${id}"]`, list); $$('.studio-card', list).forEach((x) => x.classList.toggle('is-active', x === c)); c?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }); map.fit(); }
  }
  on(root, 'click', '[data-sport]', (e, b) => { st.sport = b.dataset.sport; $$('[data-sport]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
  on(root, 'click', '[data-toggle]', (e, b) => { const k = b.dataset.toggle; st[k] = !st[k]; b.setAttribute('aria-pressed', st[k]); draw(); });
  on(list, 'mouseover', '[data-card]', (e, c) => map?.setActive(c.dataset.card));
  $('#eq', root).oninput = (e) => { st.q = e.target.value; draw(); };
  $('[data-price]', root).onchange = (e) => { st.maxPrice = Number(e.target.value); draw(); };
  $('[data-near]', root).onclick = () => navigator.geolocation?.getCurrentPosition((p) => { st.near = [p.coords.latitude, p.coords.longitude]; draw(); }, () => alert(t('explore.nearDenied')));
  $('[data-maptoggle]', root).onclick = (e) => { const ex = $('[data-explore]', root); ex.classList.toggle('show-map'); e.currentTarget.textContent = ex.classList.contains('show-map') ? '☰ ' + t('explore.showList') : '🗺 ' + t('explore.showMap'); map?.resize(); map?.fit(); };

  try { all = await get('/api/studios'); } catch (e) { list.innerHTML = `<div class="alert alert--danger">${esc(e.message)}</div>`; return; }
  draw();
  map = await createMap($('[data-map]', root));
  draw();
  return () => map?.destroy();
}
