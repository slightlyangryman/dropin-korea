import { get } from '../core/api.js';
import { t, tx } from '../core/i18n.js';
import { esc, fmtDT } from '../core/dom.js';
export default async function notices(root) {
  const list = await get('/api/notices');
  root.innerHTML = `<div class="container page stack-lg" style="max-width:820px"><h1>${esc(t('nav.notices'))}</h1>
    ${list.map((n) => `<article class="card card--pad"><div class="row row--between"><h3 class="mb-0">${n.pinned ? '📌 ' : ''}${esc(tx(n.title))}</h3><span class="badge">${esc(t('notice.cat.' + (n.category || 'service')))}</span></div><p class="muted mt-2" style="white-space:pre-line">${esc(tx(n.body))}</p><span class="subtle">${esc(fmtDT(n.createdAt))}</span></article>`).join('') || `<div class="empty">${esc(t('common.none'))}</div>`}</div>`;
}
