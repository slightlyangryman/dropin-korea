import { get } from '../core/api.js';
import { t } from '../core/i18n.js';
import { esc, studioName, sportName, loading } from '../core/dom.js';
import { studioEditor } from '../components/studio-editor.js';
import { navigate } from '../core/router.js';

/** 사업자 콘솔 — 권한 받은 업체 목록 → 업체별 관리 (scope에 따라 탭 노출) */
export default async function partner(root, params, q) {
  root.innerHTML = `<div class="container page">${loading()}</div>`;
  const me = await get('/api/auth/me');
  const ids = me.grants.map((g) => g.studioId);
  if (params.id) {
    root.innerHTML = `<div class="container page stack"><a href="#/partner" class="subtle">← ${esc(t('partner.myStudios'))}</a><div data-ed></div></div>`;
    return studioEditor(root.querySelector('[data-ed]'), params.id, { initialTab: q.tab, onDeleted: () => navigate('/partner') });
  }
  if (ids.length === 1 && me.user.role !== 'admin') return navigate('/partner/studio/' + ids[0]);
  const studios = await Promise.all(ids.map((id) => get('/api/studios/' + id).catch(() => null)));
  root.innerHTML = `<div class="container page stack-lg"><h1>${esc(t('partner.consoleTitle'))}</h1>
    ${studios.filter(Boolean).length ? `<div class="grid grid-3">${studios.filter(Boolean).map((s) => `<a class="card card--pad stack" href="#/partner/studio/${esc(s.id)}" style="color:inherit;text-decoration:none"><b>${esc(studioName(s))}</b><span class="subtle">${esc(sportName(s.sport))} · ${esc(s.city)}</span><span class="subtle">${me.grants.find((g) => g.studioId === s.id).scopes.length} ${esc(t('partner.permissions'))}</span></a>`).join('')}</div>`
    : `<div class="empty"><p>${esc(t('partner.noStudios'))}</p><a class="btn" href="#/partner/apply">${esc(t('nav.becomePartner'))}</a></div>`}
    ${me.user.role === 'admin' ? `<div class="alert">${esc(t('partner.adminHint'))} <a href="#/admin/studios">${esc(t('nav.admin'))}</a></div>` : ''}</div>`;
}
