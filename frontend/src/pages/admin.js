import { get, post, patch, put, del } from '../core/api.js';
import { store } from '../core/store.js';
import { t, tx } from '../core/i18n.js';
import { esc, $, on, krw, fmtDT, fmtDate, statusBadge, toast, errMsg, modal, confirmBox, studioName, sportName, loading } from '../core/dom.js';
import { navigate } from '../core/router.js';
import { studioEditor, settlementTable } from '../components/studio-editor.js';

/**
 * 관리자 콘솔 — 섹션 추가/제거는 SECTIONS 배열만 수정
 */
const SECTIONS = [
  { id: 'dashboard', icon: '📊', render: dashboard },
  { id: 'studios', icon: '🏢', render: studios },
  { id: 'bookings', icon: '🗓', render: bookings, module: 'bookings' },
  { id: 'applications', icon: '📝', render: applications, module: 'business' },
  { id: 'users', icon: '👥', render: users },
  { id: 'settlements', icon: '💰', render: settlements, module: 'settlements' },
  { id: 'notices', icon: '📢', render: notices, module: 'notices' },
  { id: 'settings', icon: '⚙️', render: settings }
];

export default async function admin(root, params, q) {
  if (params.id) {
    root.innerHTML = `<div class="container page stack"><a href="#/admin/studios" class="subtle">← ${esc(t('admin.studios'))}</a><div data-ed></div></div>`;
    return studioEditor(root.querySelector('[data-ed]'), params.id, { initialTab: q.tab, onDeleted: () => navigate('/admin/studios') });
  }
  const secs = SECTIONS.filter((s) => !s.module || store.hasModule(s.module));
  const cur = secs.find((s) => s.id === params.tab) || secs[0];
  root.innerHTML = `<div class="container page"><div class="console">
    <nav class="side-nav" role="tablist" aria-label="${esc(t('nav.admin'))}">${secs.map((s) => `<button role="tab" aria-selected="${s === cur}" data-sec="${s.id}"><span>${s.icon} ${esc(t('admin.' + s.id))}</span></button>`).join('')}</nav>
    <section data-body role="tabpanel">${loading()}</section></div></div>`;
  on(root, 'click', '[data-sec]', (e, b) => navigate('/admin/' + b.dataset.sec));
  try { await cur.render($('[data-body]', root)); } catch (e) { $('[data-body]', root).innerHTML = `<div class="alert alert--danger">${esc(errMsg(e))}</div>`; }
}

async function dashboard(el) {
  const s = await get('/api/admin/stats');
  const k = (v, l, href) => `<a class="card kpi" href="${href || '#/admin'}" style="color:inherit;text-decoration:none"><b>${v}</b><span>${esc(t(l))}</span></a>`;
  el.innerHTML = `<h1>${esc(t('admin.dashboard'))}</h1><div class="grid grid-4">
    ${k(s.pendingRequests, 'admin.kpi.pendingRequests', '#/admin/bookings')}${k(s.pendingApplications, 'admin.kpi.pendingApps', '#/admin/applications')}${k(s.bookingsToday, 'admin.kpi.today', '#/admin/bookings')}
    ${k(s.studios, 'admin.kpi.studios', '#/admin/studios')}${k(s.users, 'admin.kpi.users', '#/admin/users')}${k(s.partners, 'admin.kpi.partners', '#/admin/users')}
    ${k(krw(s.gmvKRW), 'admin.kpi.gmv', '#/admin/settlements')}${k(krw(s.commissionKRW), 'admin.kpi.commission', '#/admin/settlements')}</div>
    ${s.pendingRequests ? `<div class="alert alert--warn mt-4">${esc(t('admin.requestsWaiting', { n: s.pendingRequests }))} <a href="#/admin/bookings">→</a></div>` : ''}`;
}

async function studios(el) {
  const list = await get('/api/admin/studios');
  el.innerHTML = `<div class="row row--between"><h1 class="mb-0">${esc(t('admin.studios'))}</h1><button class="btn" data-new>＋ ${esc(t('admin.newStudio'))}</button></div>
    <div class="table-wrap mt-4"><table class="table"><thead><tr><th>${esc(t('settle.studio'))}</th><th>${esc(t('explore.sport'))}</th><th>${esc(t('checkout.type'))}</th><th class="num">${esc(t('editor.price'))}</th><th>${esc(t('common.status'))}</th><th class="num">${esc(t('admin.partners'))}</th><th></th></tr></thead><tbody>
    ${list.map((s) => `<tr><td><b>${esc(studioName(s))}</b><br><span class="subtle">${esc(s.district)}, ${esc(s.city)}</span>${s.sample ? ` <span class="badge badge--warn">${esc(t('common.sample'))}</span>` : ''}</td><td>${esc(sportName(s.sport))}</td><td>${esc(t('mode.' + s.bookingMode))}</td><td class="num">${krw(s.priceKRW)}</td><td>${esc(t('status.' + s.status))}</td><td class="num">${s.partners}</td>
      <td><a class="btn btn--sm btn--ghost" href="#/admin/studio/${esc(s.id)}">${esc(t('common.edit'))}</a></td></tr>`).join('')}</tbody></table></div>`;
  $('[data-new]', el).onclick = async () => {
    const r = await modal({ title: t('admin.newStudio'), body: `<form class="stack"><label class="field"><span>${esc(t('editor.nameEn'))}</span><input class="input" name="name" required></label><label class="field"><span>${esc(t('editor.nameKo'))}</span><input class="input" name="nameKo"></label>
      <label class="field"><span>${esc(t('explore.sport'))}</span><select class="input" name="sport">${store.state.config.sports.map((s) => `<option value="${s.id}">${s.icon} ${esc(sportName(s.id))}</option>`).join('')}</select></label>
      <label class="field"><span>${esc(t('editor.city'))}</span><input class="input" name="city" value="Seoul"></label>
      <label class="field"><span>${esc(t('editor.bookingMode'))}</span><select class="input" name="bookingMode"><option value="request">${esc(t('mode.request'))}</option><option value="instant">${esc(t('mode.instant'))}</option></select></label></form>`,
      actions: [{ label: t('common.cancel'), value: '', cls: 'btn--ghost' }, { label: t('common.create'), value: 'ok' }] });
    if (r.value !== 'ok' || !r.form.name) return;
    try { const s = await post('/api/studios', r.form); navigate('/admin/studio/' + s.id); } catch (e) { toast(errMsg(e), 'error'); }
  };
}

async function bookings(el) {
  const { bookingsTab } = await import('../components/studio-editor.js');
  el.innerHTML = `<h1>${esc(t('admin.bookings'))}</h1><p class="muted">${esc(t('admin.bookingsHint'))}</p><div data-t></div>`;
  await bookingsTab($('[data-t]', el), { id: '' }, {}, (f) => get('/api/admin/bookings' + (f ? '?status=' + f : '')));
}

async function applications(el) {
  const list = await get('/api/admin/applications');
  const ntsText = (n) => n.mode === 'nts' ? (n.valid ? `✓ NTS ${esc(n.status)}` : '✕ NTS mismatch') : n.mode === 'skipped' ? t('admin.ntsSkipped') : 'NTS error';
  el.innerHTML = `<h1>${esc(t('admin.applications'))}</h1><div class="stack">${list.map((a) => `<article class="card card--pad stack">
      <div class="row row--between"><b>${esc(a.studioName)} <span class="subtle">· ${esc(sportName(a.sport))}</span></b>${statusBadge(a.status)}</div>
      <div class="subtle">${esc(a.bizName)} · ${esc(a.ownerName)} · ${esc(a.brn.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3'))} · ${esc(t('partner.openDate'))} ${esc(a.openDate)} · ${esc(a.phone)} · ${esc(a.email)}</div>
      <div class="subtle">${esc(a.address)}${a.ecommerceRegNo ? ' · ' + esc(a.ecommerceRegNo) : ''}</div>
      <div><span class="badge badge--instant">✓ ${esc(t('admin.checksum'))}</span> <span class="badge">${ntsText(a.verification?.nts || {})}</span></div>
      ${a.message ? `<p class="muted mb-0">“${esc(a.message)}”</p>` : ''}
      ${a.status === 'pending' ? `<div class="row"><button class="btn btn--sm" data-approve="${a.id}">${esc(t('admin.approve'))}</button><button class="btn btn--sm btn--danger" data-reject="${a.id}">${esc(t('admin.reject'))}</button></div>` : `<span class="subtle">${esc(fmtDT(a.reviewedAt))}${a.studioId ? ` · <a href="#/admin/studio/${esc(a.studioId)}">${esc(t('common.edit'))}</a>` : ''}</span>`}
    </article>`).join('') || `<div class="empty">${esc(t('common.none'))}</div>`}</div>`;
  on(el, 'click', '[data-approve]', async (e, b) => {
    const all = await get('/api/admin/studios');
    const r = await modal({ title: t('admin.approve'), body: `<form class="stack"><label class="field"><span>${esc(t('admin.linkStudio'))}</span><select class="input" name="studioId"><option value="">＋ ${esc(t('admin.createNew'))}</option>${all.map((s) => `<option value="${s.id}">${esc(studioName(s))}</option>`).join('')}</select></label><p class="hint">${esc(t('admin.approveHint'))}</p></form>`,
      actions: [{ label: t('common.cancel'), value: '', cls: 'btn--ghost' }, { label: t('admin.approve'), value: 'ok' }] });
    if (r.value !== 'ok') return;
    try { const a = await post(`/api/admin/applications/${b.dataset.approve}/approve`, { studioId: r.form.studioId || undefined }); toast(t('common.saved')); navigate('/admin/studio/' + a.studioId); } catch (er) { toast(errMsg(er), 'error'); }
  });
  on(el, 'click', '[data-reject]', async (e, b) => {
    const r = await modal({ title: t('admin.reject'), body: `<form><label class="field"><span>${esc(t('admin.rejectReason'))}</span><textarea class="input" name="note"></textarea></label></form>`, actions: [{ label: t('common.cancel'), value: '', cls: 'btn--ghost' }, { label: t('admin.reject'), value: 'ok', cls: 'btn--danger' }] });
    if (r.value === 'ok') { await post(`/api/admin/applications/${b.dataset.reject}/reject`, r.form); applications(el); }
  });
}

async function users(el) {
  const [list, scopes, studiosAll] = await Promise.all([get('/api/admin/users'), get('/api/admin/scopes'), get('/api/admin/studios')]);
  const sName = (id) => { const s = studiosAll.find((x) => x.id === id); return s ? studioName(s) : id; };
  el.innerHTML = `<h1>${esc(t('admin.users'))}</h1><p class="muted">${esc(t('admin.usersHint'))}</p>
    <div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('admin.user'))}</th><th>${esc(t('admin.role'))}</th><th>${esc(t('admin.grants'))}</th><th></th></tr></thead><tbody>
    ${list.map((u) => `<tr><td><b>${esc(u.name)}</b><br><span class="subtle">${esc(u.email)} · ${esc(u.provider)}</span></td>
      <td><select class="input" style="min-height:34px;width:auto" data-role="${u.id}">${['customer', 'partner', 'admin'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${esc(t('role.' + r))}</option>`).join('')}</select></td>
      <td>${u.grants.map((g) => `<div><b>${esc(sName(g.studioId))}</b> <span class="subtle">${g.scopes.length}/${Object.keys(scopes).length}</span> <button class="btn btn--sm btn--ghost" data-grant="${u.id}" data-studio="${g.studioId}">${esc(t('common.edit'))}</button></div>`).join('') || '<span class="subtle">—</span>'}</td>
      <td><button class="btn btn--sm" data-grant="${u.id}">＋ ${esc(t('admin.addGrant'))}</button></td></tr>`).join('')}</tbody></table></div>`;
  on(el, 'change', '[data-role]', async (e, s) => { try { await patch('/api/admin/users/' + s.dataset.role, { role: s.value }); toast(t('common.saved')); } catch (er) { toast(errMsg(er), 'error'); users(el); } });
  on(el, 'click', '[data-grant]', async (e, b) => {
    const u = list.find((x) => x.id === b.dataset.grant); const g = u.grants.find((x) => x.studioId === b.dataset.studio);
    const r = await modal({ title: t('admin.grantTitle', { name: u.name }), body: `<form class="stack">
      <label class="field"><span>${esc(t('settle.studio'))}</span><select class="input" name="studioId" ${g ? 'disabled' : ''}>${studiosAll.map((s) => `<option value="${s.id}" ${g?.studioId === s.id ? 'selected' : ''}>${esc(studioName(s))}</option>`).join('')}</select></label>
      ${Object.entries(scopes).map(([k, d]) => `<label class="check"><input type="checkbox" name="${k}" ${!g || g.scopes.includes(k) ? 'checked' : ''}> <span><b>${esc(t('scope.' + k))}</b><br><span class="subtle">${esc(d)}</span></span></label>`).join('')}
      <p class="hint">${esc(t('admin.grantHint'))}</p></form>`,
      actions: [{ label: t('common.cancel'), value: '', cls: 'btn--ghost' }, { label: t('common.save'), value: 'ok' }] });
    if (r.value !== 'ok') return;
    const chosen = Object.keys(scopes).filter((k) => r.form[k]);
    try { await put('/api/admin/grants', { userId: u.id, studioId: g?.studioId || r.form.studioId, scopes: chosen }); toast(t('common.saved')); users(el); } catch (er) { toast(errMsg(er), 'error'); }
  });
}

async function settlements(el) {
  const rows = await get('/api/admin/settlements');
  el.innerHTML = `<h1>${esc(t('admin.settlements'))}</h1>${settlementTable(rows, { admin: true })}`;
  on(el, 'click', '[data-pay]', async (e, b) => {
    const [sid, m] = b.dataset.pay.split('|');
    if (await confirmBox(t('settle.markPaid'), t('settle.markPaidConfirm', { m }))) { await post(`/api/admin/settlements/${sid}/${m}/paid`, {}); settlements(el); }
  });
}

async function notices(el) {
  const list = await get('/api/notices');
  el.innerHTML = `<h1>${esc(t('admin.notices'))}</h1><form class="card card--pad stack" data-f><div class="form-grid">
    <label class="field"><span>${esc(t('common.title'))} (EN)</span><input class="input" name="title_en"></label><label class="field"><span>${esc(t('common.title'))} (KO)</span><input class="input" name="title_ko"></label></div>
    <div class="form-grid"><label class="field"><span>${esc(t('common.body'))} (EN)</span><textarea class="input" name="body_en"></textarea></label><label class="field"><span>${esc(t('common.body'))} (KO)</span><textarea class="input" name="body_ko"></textarea></label></div>
    <div class="row"><select class="input" name="category" style="width:auto">${['service', 'policy', 'event'].map((c) => `<option value="${c}">${esc(t('notice.cat.' + c))}</option>`).join('')}</select><label class="check"><input type="checkbox" name="pinned"> ${esc(t('common.pinned'))}</label><button class="btn">${esc(t('common.add'))}</button></div>
    <p class="hint mb-0">${esc(t('admin.noticeHint'))}</p></form>
    <div class="stack mt-4">${list.map((n) => `<div class="card card--pad row row--between"><div><b>${n.pinned ? '📌 ' : ''}${esc(tx(n.title))}</b> <span class="badge">${esc(t('notice.cat.' + (n.category || 'service')))}</span><br><span class="subtle">${esc(fmtDT(n.createdAt))}</span></div><button class="btn btn--sm btn--danger" data-del="${n.id}">${esc(t('common.delete'))}</button></div>`).join('')}</div>`;
  $('[data-f]', el).onsubmit = async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    try { await post('/api/notices', { title: { en: d.title_en, ko: d.title_ko }, body: { en: d.body_en, ko: d.body_ko }, pinned: !!d.pinned, category: d.category }); notices(el); } catch (er) { toast(errMsg(er), 'error'); } };
  on(el, 'click', '[data-del]', async (e, b) => { await del('/api/notices/' + b.dataset.del); notices(el); });
}

async function settings(el) {
  const c = store.state.config; const co = c.company || {};
  const todo = Object.entries(co).filter(([k, v]) => typeof v === 'string' && /^\[.*\]$/.test(v)).map(([k]) => k);
  el.innerHTML = `<h1>${esc(t('admin.settings'))}</h1><p class="muted">${esc(t('admin.settingsHint'))}</p>
    ${todo.length ? `<div class="alert alert--warn">⚠ ${esc(t('admin.companyTodo'))}: <b>${esc(todo.join(', '))}</b> — backend/content/company.json</div>` : ''}
    <div class="table-wrap mt-4"><table class="table"><tbody>
      <tr><th>Modules</th><td>${c.modules.map((m) => `<span class="badge">${esc(m)}</span>`).join(' ')}</td></tr>
      <tr><th>Map</th><td>${esc(c.map?.provider)} ${c.map?.provider === 'google' && !c.map?.googleMapsApiKey ? '<span class="badge badge--warn">key missing → leaflet</span>' : ''}</td></tr>
      <tr><th>Google login</th><td>${c.auth?.googleClientId ? '✓ configured' : '<span class="badge badge--warn">GOOGLE_CLIENT_ID missing</span>'} ${c.auth?.devLogin ? '<span class="badge badge--warn">DEV_LOGIN on</span>' : ''}</td></tr>
      <tr><th>NTS verification</th><td>${c.business?.ntsEnabled ? '✓' : '<span class="badge badge--warn">NTS_SERVICE_KEY missing (checksum only)</span>'}</td></tr>
      <tr><th>Payments</th><td>${esc(c.payments?.provider)} ${c.payments?.testMode ? '<span class="badge badge--warn">test mode</span>' : ''}</td></tr>
      <tr><th>Commission</th><td>${Math.round(c.commissionRate * 100)}%</td></tr>
      <tr><th>Request confirm window</th><td>${c.requestConfirmHours}h</td></tr>
      <tr><th>Refund rules</th><td>${c.refundRules.map((r) => `${r.hoursBefore}h+ → ${Math.round(r.rate * 100)}%`).join(' · ')}</td></tr>
    </tbody></table></div>`;
}
