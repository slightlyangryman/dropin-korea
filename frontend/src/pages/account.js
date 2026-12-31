import { get, patch, del } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, toast, errMsg, confirmBox, statusBadge, fmtDT } from '../core/dom.js';
import { navigate } from '../core/router.js';

export default async function account(root) {
  const { user } = await get('/api/auth/me');
  const apps = store.hasModule('business') ? await get('/api/business/applications/me') : [];
  root.innerHTML = `<div class="container page stack-lg" style="max-width:760px"><h1>${esc(t('nav.account'))}</h1>
    <form class="card card--pad stack" data-f><h2>${esc(t('account.profile'))}</h2>
      <div class="form-grid"><label class="field"><span>${esc(t('checkout.name'))}</span><input class="input" name="name" value="${esc(user.name)}"></label>
      <label class="field"><span>${esc(t('checkout.email'))}</span><input class="input" value="${esc(user.email)}" disabled><small class="hint">${esc(t('account.emailHint'))}</small></label>
      <label class="field"><span>${esc(t('checkout.phone'))}</span><input class="input" name="phone" value="${esc(user.phone || '')}"></label>
      <label class="field"><span>${esc(t('checkout.country'))}</span><input class="input" name="country" maxlength="2" value="${esc(user.country || '')}" placeholder="US"></label></div>
      <label class="check"><input type="checkbox" name="marketingOptIn" ${user.marketingOptIn ? 'checked' : ''}> ${esc(t('consent.marketing'))}</label>
      <div><button class="btn">${esc(t('common.save'))}</button></div></form>
    ${apps.length ? `<section class="card card--pad stack"><h2>${esc(t('account.applications'))}</h2>${apps.map((a) => `<div class="row row--between"><span>${esc(a.studioName)} · ${esc(a.bizName)}</span><span>${statusBadge(a.status)} <span class="subtle">${esc(fmtDT(a.createdAt))}</span></span></div>`).join('')}</section>` : ''}
    <section class="card card--pad stack"><h2>${esc(t('account.danger'))}</h2><p class="muted">${esc(t('account.deleteInfo'))}</p><div><button class="btn btn--danger" data-delete>${esc(t('account.delete'))}</button></div></section></div>`;
  $('[data-f]', root).onsubmit = async (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    try { const r = await patch('/api/auth/me', { ...d, marketingOptIn: !!d.marketingOptIn }); store.set({ user: { ...store.state.user, ...r.user } }); toast(t('common.saved')); } catch (er) { toast(errMsg(er), 'error'); }
  };
  $('[data-delete]', root).onclick = async () => {
    if (!(await confirmBox(t('account.delete'), t('account.deleteConfirm'), t('account.delete'), true))) return;
    await del('/api/auth/me'); store.setSession(null, null); toast(t('account.deleted')); navigate('/');
  };
}
