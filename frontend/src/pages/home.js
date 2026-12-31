import { get } from '../core/api.js';
import { store } from '../core/store.js';
import { t, tx } from '../core/i18n.js';
import { esc, sportName, loading } from '../core/dom.js';
import { navigate } from '../core/router.js';
import { studioCard } from '../components/studio-card.js';

export default async function home(root) {
  const sports = store.state.config?.sports || [];
  root.innerHTML = `
  <section class="hero"><div class="container stack-lg">
    <div class="stack"><span class="badge badge--brand">${esc(t('home.kicker'))}</span>
      <h1>${esc(t('home.title'))}</h1><p class="muted" style="max-width:620px;font-size:1.05rem">${esc(t('home.subtitle'))}</p></div>
    <form class="search" role="search" data-search><label class="sr-only" for="q">${esc(t('explore.search'))}</label>
      <input id="q" name="q" placeholder="${esc(t('home.searchPh'))}" autocomplete="off"><button class="btn">${esc(t('home.searchBtn'))}</button></form>
    <div class="grid grid-4" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${sports.map((s) => `<a class="sport-tile" href="#/explore?sport=${s.id}"><span aria-hidden="true">${s.icon}</span>${esc(sportName(s.id))}</a>`).join('')}</div>
  </div></section>
  <div class="container page stack-lg">
    <div data-notice></div>
    <section><h2>${esc(t('home.how'))}</h2><div class="grid grid-3 how">
      <div class="card"><h3>🔎 ${esc(t('home.how1'))}</h3><p class="muted mb-0">${esc(t('home.how1d'))}</p></div>
      <div class="card"><h3>⚡ ${esc(t('home.how2'))}</h3><p class="muted mb-0">${esc(t('home.how2d'))}</p></div>
      <div class="card"><h3>🤝 ${esc(t('home.how3'))}</h3><p class="muted mb-0">${esc(t('home.how3d', { h: store.state.config?.requestConfirmHours || 12 }))}</p></div></div></section>
    <section><div class="row row--between"><h2 class="mb-0">${esc(t('home.popular'))}</h2><a href="#/explore">${esc(t('home.seeAll'))} →</a></div><div class="grid grid-3 mt-4" data-list>${loading()}</div></section>
    <section class="card card--pad row row--between"><div><h3 class="mb-0">${esc(t('home.partnerCta'))}</h3><p class="muted mb-0">${esc(t('home.partnerCtaD'))}</p></div><a class="btn btn--accent" href="#/partner/apply">${esc(t('nav.becomePartner'))}</a></section>
  </div>`;
  root.querySelector('[data-search]').onsubmit = (e) => { e.preventDefault(); navigate('/explore?q=' + encodeURIComponent(e.target.q.value)); };
  try {
    const [list, notices] = await Promise.all([get('/api/studios'), store.hasModule('notices') ? get('/api/notices') : []]);
    root.querySelector('[data-list]').innerHTML = list.slice(0, 6).map(studioCard).join('');
    const pin = notices.find((n) => n.pinned);
    if (pin) root.querySelector('[data-notice]').innerHTML = `<a class="alert" style="display:block" href="#/notices">📢 <b>${esc(tx(pin.title))}</b> — ${esc(tx(pin.body))}</a>`;
  } catch (e) { root.querySelector('[data-list]').innerHTML = `<div class="alert alert--danger">${esc(e.message)}</div>`; }
}
