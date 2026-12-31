import { get } from './core/api.js';
import { store } from './core/store.js';
import { initLang, t } from './core/i18n.js';
import { initRouter, render } from './core/router.js';
import { renderHeader, renderFooter } from './components/layout.js';
import { showConsentBanner } from './features/legal/consent-banner.js';
import { ROUTES } from './routes.js';

async function boot() {
  initLang();
  const main = document.getElementById('main');
  try {
    store.set({ config: await get('/api/config') });
  } catch (e) {
    main.innerHTML = `<div class="container page"><div class="alert alert--danger"><b>API unreachable.</b> ${e.message}<br>Run <code>cd backend && npm start</code> and open http://localhost:8080</div></div>`;
    return;
  }
  if (store.state.token) {
    try { const me = await get('/api/auth/me'); store.set({ user: me.user, grants: me.grants }); } catch { store.setSession(null, null); }
  }
  renderHeader(); renderFooter();
  let prev = { lang: store.state.lang, user: store.state.user?.id, role: store.state.user?.role };
  store.subscribe((s) => {
    const now = { lang: s.lang, user: s.user?.id, role: s.user?.role };
    if (now.lang !== prev.lang || now.user !== prev.user || now.role !== prev.role) {
      renderHeader(); renderFooter();
      if (now.lang !== prev.lang) render();
    }
    prev = now;
  });
  initRouter(ROUTES, main);
  showConsentBanner();
}
boot();
