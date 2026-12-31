import { store } from '../core/store.js';
import { t, setLang, lang } from '../core/i18n.js';
import { esc, $, todoMark } from '../core/dom.js';
import { APP_CONFIG } from '../config.js';
import { navigate } from '../core/router.js';
import { googleSignOut } from '../features/auth/google.js';

export function renderHeader() {
  const u = store.state.user; const c = store.state.config || {};
  const nav = [['/explore', t('nav.explore')], ['/notices', t('nav.notices')], ...(u?.role === 'partner' || u?.role === 'admin' ? [['/partner', t('nav.partner')]] : []), ...(u?.role === 'admin' ? [['/admin', t('nav.admin')]] : [])];
  $('#header').innerHTML = `
    ${c.payments?.testMode ? `<div class="pilot-bar">${esc(t('pilot.bar'))}</div>` : ''}
    <header class="site-header"><div class="container">
      <button class="icon-btn burger" type="button" aria-label="Menu" aria-expanded="false" data-burger>☰</button>
      <a class="logo" href="#/" aria-label="${esc(c.company?.serviceName || 'Drop-in Korea')}"><i>D</i><span class="logo__text">${esc(c.company?.serviceName || 'Drop-in Korea')}</span></a>
      <nav class="nav" aria-label="Main">${nav.map(([p, l]) => `<a href="#${p}" data-nav="${p}">${esc(l)}</a>`).join('')}</nav>
      <div class="header-actions">
        <label class="sr-only" for="lang">${esc(t('common.language'))}</label>
        <select id="lang" class="lang-select">${APP_CONFIG.LANGS.map((l) => `<option value="${l.id}" ${l.id === lang() ? 'selected' : ''}>${l.label}</option>`).join('')}</select>
        ${u ? `<div class="menu" data-menu><button class="icon-btn" type="button" aria-haspopup="true" aria-label="${esc(t('nav.account'))}"><span class="avatar">${u.picture ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : esc((u.name || '?')[0].toUpperCase())}</span></button>
          <div class="menu__panel" role="menu">
            <div class="subtle" style="padding:8px 12px">${esc(u.email)}<br><span class="badge badge--brand">${esc(t('role.' + u.role))}</span></div>
            <a href="#/me/bookings" role="menuitem">${esc(t('nav.myBookings'))}</a>
            <a href="#/me/account" role="menuitem">${esc(t('nav.account'))}</a>
            ${u.role === 'customer' ? `<a href="#/partner/apply" role="menuitem">${esc(t('nav.becomePartner'))}</a>` : ''}
            <button type="button" data-logout role="menuitem">${esc(t('nav.logout'))}</button>
          </div></div>`
        : `<a class="btn btn--sm" href="#/login">${esc(t('nav.login'))}</a>`}
      </div></div></header>`;
  const h = $('#header');
  $('#lang', h).onchange = (e) => setLang(e.target.value);
  $('[data-burger]', h).onclick = (e) => { const n = $('.nav', h); n.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', n.classList.contains('open')); };
  $('.nav', h).onclick = () => $('.nav', h).classList.remove('open');
  const menu = $('[data-menu]', h);
  if (menu) {
    $('button', menu).onclick = (e) => { e.stopPropagation(); menu.classList.toggle('open'); };
    document.addEventListener('click', () => menu.classList.remove('open'), { once: true });
    $('[data-logout]', menu).onclick = () => { googleSignOut(); store.setSession(null, null); navigate('/'); };
  }
}

/** 푸터 — 전자상거래법상 사업자 정보 표시 + 통신판매중개자 고지 + 약관 링크 */
export function renderFooter() {
  const co = store.state.config?.company || {};
  const docs = [['terms', 'legal.terms'], ['privacy', 'legal.privacy', 'strong'], ['refund', 'legal.refund'], ['safety', 'legal.safety'], ['location', 'legal.location'], ['partner', 'legal.partner']];
  $('#footer').innerHTML = `<footer class="site-footer"><div class="container">
    <nav class="footer-links" aria-label="Legal">${docs.map(([d, k, cls]) => `<a class="${cls || ''}" href="#/legal/${d}">${esc(t(k))}</a>`).join('')}<a href="#/notices">${esc(t('nav.notices'))}</a></nav>
    <p class="biz-info">
      <span>${esc(t('biz.name'))}: ${todoMark(co.name)}</span><span>${esc(t('biz.ceo'))}: ${todoMark(co.ceo)}</span>
      <span>${esc(t('biz.brn'))}: ${todoMark(co.brn)}</span><span>${esc(t('biz.ecom'))}: ${todoMark(co.ecommerceRegNo)}</span>
      <span>${esc(t('biz.address'))}: ${todoMark(co.address)}</span><span>${esc(t('biz.contact'))}: ${todoMark(co.phone)} · ${todoMark(co.email)}</span>
      <span>${esc(t('biz.hosting'))}: ${todoMark(co.hostingProvider)}</span><span>${esc(t('biz.privacyOfficer'))}: ${todoMark(co.privacyOfficer?.name)}</span>
    </p>
    <p class="intermediary">${esc(t('legal.intermediary', { name: co.name || '' }))}</p>
    <p class="subtle">© ${new Date().getFullYear()} ${esc(co.serviceName || 'Drop-in Korea')} · ${esc(t('footer.emergency'))}</p>
  </div></footer>`;
}
