import { post } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, toast, errMsg } from '../core/dom.js';
import { navigate } from '../core/router.js';
import { renderGoogleButton } from '../features/auth/google.js';

export default async function login(root, _p, q) {
  const cfg = store.state.config?.auth || {};
  const next = q.next || '/';
  root.innerHTML = `<div class="container page" style="max-width:460px"><div class="card card--pad stack-lg" style="text-align:center">
    <div><h1>${esc(t('login.title'))}</h1><p class="muted">${esc(t('login.subtitle'))}</p></div>
    <div data-google style="display:flex;justify-content:center;min-height:44px"></div>
    ${!cfg.googleClientId ? `<div class="alert alert--warn" style="text-align:left">${esc(t('login.googleMissing'))}</div>` : ''}
    <p class="hint">${t('login.agree', { terms: `<a href="#/legal/terms">${esc(t('legal.terms'))}</a>`, privacy: `<a href="#/legal/privacy">${esc(t('legal.privacy'))}</a>` })}</p>
    ${cfg.devLogin ? `<details style="text-align:left"><summary class="subtle">🧪 ${esc(t('login.dev'))}</summary>
      <form class="stack mt-4" data-dev><label class="field"><span>Email</span><input class="input" name="email" type="email" required value="traveler@example.com"></label>
      <label class="field"><span>Role</span><select class="input" name="preset">
        <option value="traveler@example.com|customer">${esc(t('role.customer'))} (traveler@example.com)</option>
        <option value="partner@example.com|partner">${esc(t('role.partner'))} (partner@example.com → Seoul Flow Pilates)</option>
        <option value="admin@example.com|admin">${esc(t('role.admin'))} (admin@example.com)</option></select></label>
      <button class="btn btn--ghost btn--block">${esc(t('login.devBtn'))}</button></form></details>` : ''}
  </div></div>`;
  const done = (u) => { toast(t('login.welcome', { name: u.name })); navigate(decodeURIComponent(next)); };
  try { await renderGoogleButton($('[data-google]', root), done, (e) => toast(errMsg(e), 'error')); } catch (e) { $('[data-google]', root).innerHTML = `<span class="error-text">${esc(e.message)}</span>`; }
  const dev = $('[data-dev]', root);
  if (dev) {
    dev.preset.onchange = () => (dev.email.value = dev.preset.value.split('|')[0]);
    dev.onsubmit = async (e) => {
      e.preventDefault(); const role = dev.preset.value.split('|')[0] === dev.email.value ? dev.preset.value.split('|')[1] : undefined;
      try { const r = await post('/api/auth/dev-login', { email: dev.email.value, role }); store.setSession(r.token, r.user); done(r.user); } catch (er) { toast(errMsg(er), 'error'); }
    };
  }
}
