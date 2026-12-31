import { store } from './store.js';
import { t } from './i18n.js';
import { esc } from './dom.js';

/**
 * 해시 라우터 (#/path) — GitHub Pages 등 정적 호스팅에서도 새로고침 404 없음
 * routes: [{ path:'/studio/:id', load: () => import(...), auth?: 'user'|'partner'|'admin', module?: 'bookings' }]
 */
let routes = []; let cleanup = null; let outlet; let seq = 0;

export function initRouter(routeList, el) {
  routes = routeList.map((r) => ({ ...r, re: r.path === '*' ? /(?!)/ : new RegExp('^' + r.path.replace(/:(\w+)/g, '([^/]+)') + '$'), keys: [...r.path.matchAll(/:(\w+)/g)].map((m) => m[1]) }));
  outlet = el;
  window.addEventListener('hashchange', render);
  render();
}
export const navigate = (path) => { location.hash = '#' + path; };
export const currentPath = () => (location.hash.slice(1) || '/').split('?')[0];
export const currentQuery = () => Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] || ''));

export async function render() {
  const my = ++seq;
  const path = currentPath(); const query = currentQuery();
  let match = null, params = {};
  for (const r of routes) { const m = path.match(r.re); if (m) { match = r; r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); break; } }
  if (!match || (match.module && !store.hasModule(match.module))) match = routes.find((r) => r.path === '*');
  const u = store.state.user;
  if (match.auth && !u) return navigate('/login?next=' + encodeURIComponent(location.hash.slice(1) || '/'));
  if (match.auth === 'admin' && u.role !== 'admin') match = routes.find((r) => r.path === '*');
  if (match.auth === 'partner' && !['partner', 'admin'].includes(u.role)) return navigate('/partner/apply');
  if (typeof cleanup === 'function') { try { cleanup(); } catch {} cleanup = null; }
  outlet.innerHTML = '';
  window.scrollTo(0, 0);
  try {
    const mod = await match.load();
    const c = await mod.default(outlet, params, query);
    // 렌더 도중 다른 화면으로 이동한 경우 이전 화면 정리
    if (my !== seq) { if (typeof c === 'function') c(); return; }
    cleanup = c;
  } catch (e) {
    console.error(e);
    outlet.innerHTML = `<div class="container page"><div class="alert alert--danger">${esc(t('common.error'))}: ${esc(e.message)}</div></div>`;
  }
  document.querySelectorAll('[data-nav]').forEach((a) => a.setAttribute('aria-current', path.startsWith(a.dataset.nav) ? 'page' : 'false'));
  outlet.focus({ preventScroll: true });
}
