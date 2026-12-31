import { get, post, patch, put, del } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, $$, on, toast, errMsg, krw, fmtDate, todayKST, addDays, statusBadge, confirmBox, studioName, sportName, fmtDT } from '../core/dom.js';
import { postPlaceholder, PLATFORM } from '../features/social/embed.js';

/**
 * 업체 관리 에디터 — 관리자·사업자 공용
 * 보이는 탭 = 사용자의 scope (서버가 최종 검증)
 * 탭 추가/제거: TABS 배열만 수정
 */
const TABS = [
  { id: 'profile', scope: 'studio.profile', render: profileTab },
  { id: 'pricing', scope: 'studio.pricing', render: pricingTab },
  { id: 'photos', scope: 'studio.media', render: photosTab },
  { id: 'schedule', scope: 'studio.schedule', render: scheduleTab },
  { id: 'notices', scope: 'studio.notices', render: noticesTab },
  { id: 'bookings', scope: 'bookings.manage', render: bookingsTab },
  { id: 'settlement', scope: 'settlement.view', render: settlementTab },
  { id: 'admin', scope: 'admin', render: adminTab }
];

export async function studioEditor(root, id, { initialTab, onDeleted } = {}) {
  let s = await get(`/api/studios/${id}`);
  const scopes = [...s.myScopes, ...(store.isAdmin ? ['admin'] : [])];
  const tabs = TABS.filter((x) => scopes.includes(x.scope));
  let current = tabs.find((x) => x.id === initialTab) ? initialTab : tabs[0]?.id;
  const reload = async () => { s = await get(`/api/studios/${id}`); };

  async function draw() {
    root.innerHTML = `
      <div class="row row--between"><div><h2 class="mb-0">${esc(studioName(s))}</h2>
        <div class="subtle">${esc(sportName(s.sport))} · ${esc(s.city)} · <span class="badge">${esc(t('status.' + s.status))}</span> ${s.sample ? `<span class="badge badge--warn">${esc(t('common.sample'))}</span>` : ''}</div></div>
        <a class="btn btn--ghost btn--sm" href="#/studio/${esc(s.id)}" target="_blank">${esc(t('editor.viewPublic'))} ↗</a></div>
      <div class="tabs mt-4" role="tablist">${tabs.map((x) => `<button class="tab" role="tab" aria-selected="${x.id === current}" data-tab="${x.id}">${esc(t('editor.tab.' + x.id))}</button>`).join('')}</div>
      <div class="mt-4" data-panel role="tabpanel"></div>`;
    on(root, 'click', '[data-tab]', (e, b) => { current = b.dataset.tab; draw(); });
    const panel = $('[data-panel]', root);
    if (!tabs.length) { panel.innerHTML = `<div class="alert alert--warn">${esc(t('editor.noScopes'))}</div>`; return; }
    await TABS.find((x) => x.id === current).render(panel, s, { reload: async () => { await reload(); await draw(); }, onDeleted });
  }
  await draw();
}

/* ───────── helpers ───────── */
const field = (name, label, value = '', { type = 'text', hint = '', attrs = '' } = {}) => type === 'textarea'
  ? `<label class="field"><span>${esc(label)}</span><textarea class="input" name="${name}" ${attrs}>${esc(value)}</textarea>${hint ? `<small class="hint">${esc(hint)}</small>` : ''}</label>`
  : `<label class="field"><span>${esc(label)}</span><input class="input" type="${type}" name="${name}" value="${esc(value)}" ${attrs}>${hint ? `<small class="hint">${esc(hint)}</small>` : ''}</label>`;

async function saveForm(form, s, mapFn, reload) {
  const data = mapFn(Object.fromEntries(new FormData(form)));
  try { await patch(`/api/studios/${s.id}`, data); toast(t('common.saved')); await reload(); }
  catch (e) { toast(errMsg(e), 'error'); }
}

/* ───────── tabs ───────── */
function profileTab(el, s, { reload }) {
  const so = s.social || {};
  el.innerHTML = `<form class="stack-lg" data-f>
    <div class="form-grid">${field('name', t('editor.nameEn'), s.name, { attrs: 'required' })}${field('nameKo', t('editor.nameKo'), s.nameKo)}
      ${field('phone', t('editor.phone'), s.phone)}${field('hours', t('editor.hours'), s.hours, { hint: 'e.g. Mon–Fri 07:00–22:00' })}</div>
    ${field('description', t('editor.description'), s.description, { type: 'textarea' })}
    <div class="form-grid">${field('address', t('editor.address'), s.address)}${field('district', t('editor.district'), s.district)}${field('city', t('editor.city'), s.city)}</div>
    <div class="form-grid">${field('lat', t('editor.lat'), s.lat, { type: 'number', attrs: 'step="any"' })}${field('lng', t('editor.lng'), s.lng, { type: 'number', attrs: 'step="any"', hint: t('editor.coordHint') })}</div>
    <div class="form-grid">${field('languages', t('editor.languages'), (s.languages || []).join(', '), { hint: 'ko, en, ja, zh' })}${field('amenities', t('editor.amenities'), (s.amenities || []).join(', '), { hint: 'shower, locker, towel, mat, rental' })}</div>
    ${field('whatToBring', t('editor.whatToBring'), s.whatToBring, { type: 'textarea' })}
    ${field('policyNote', t('editor.policyNote'), s.policyNote, { type: 'textarea', hint: t('editor.policyNoteHint') })}
    <fieldset class="card card--pad"><legend class="label">${esc(t('editor.socialLinks'))}</legend><div class="form-grid">
      ${['instagram', 'facebook', 'x', 'naver', 'website', 'kakao'].map((k) => field('social.' + k, PLATFORM[k].label, so[k], { type: 'url', attrs: 'placeholder="https://"' })).join('')}</div></fieldset>
    <div><button class="btn">${esc(t('common.save'))}</button></div></form>`;
  $('[data-f]', el).onsubmit = (e) => { e.preventDefault(); saveForm(e.target, s, (d) => {
    const social = {}; for (const k of Object.keys(d)) if (k.startsWith('social.')) { if (d[k]) social[k.slice(7)] = d[k]; delete d[k]; }
    return { ...d, lat: Number(d.lat), lng: Number(d.lng), social };
  }, reload); };
}

function pricingTab(el, s, { reload }) {
  el.innerHTML = `<form class="stack" data-f style="max-width:480px">
    ${field('priceKRW', t('editor.price'), s.priceKRW, { type: 'number', attrs: 'min="0" step="1000" required', hint: t('editor.priceHint', { rate: Math.round((store.state.config?.commissionRate || 0) * 100) }) })}
    ${field('durationMin', t('editor.duration'), s.durationMin, { type: 'number', attrs: 'min="0" step="5"' })}
    <div class="alert">${esc(t('editor.payoutPreview'))}: <b data-payout></b></div>
    <button class="btn">${esc(t('common.save'))}</button></form>`;
  const f = $('[data-f]', el); const rate = store.state.config?.commissionRate || 0;
  const upd = () => ($('[data-payout]', el).textContent = krw(Number(f.priceKRW.value) * (1 - rate)));
  f.priceKRW.oninput = upd; upd();
  f.onsubmit = (e) => { e.preventDefault(); saveForm(f, s, (d) => ({ priceKRW: Number(d.priceKRW), durationMin: Number(d.durationMin) }), reload); };
}

async function fileToDataUrl(file, max = 1600) {
  const img = await createImageBitmap(file); const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
}

function photosTab(el, s, { reload }) {
  const photos = s.photos || []; const posts = s.posts || [];
  el.innerHTML = `<div class="stack-lg">
    <section class="stack"><h3>${esc(t('editor.photos'))} <span class="subtle">(${photos.length})</span></h3>
      <div class="photo-grid">${photos.map((p, i) => `<figure><img src="${esc(p.url)}" alt="${esc(p.caption)}">
        <figcaption>${i === 0 ? `<span class="badge badge--brand">${esc(t('editor.coverPhoto'))}</span>` : `<button class="btn btn--sm btn--ghost" style="background:#fff" data-cover="${p.id}">${esc(t('editor.setCover'))}</button>`}
        <button class="btn btn--sm btn--danger" style="background:#fff" data-del-photo="${p.id}" aria-label="${esc(t('common.delete'))}">✕</button></figcaption></figure>`).join('') || `<p class="muted">${esc(t('editor.noPhotos'))}</p>`}</div>
      <label class="check"><input type="checkbox" data-rights> <span>${esc(t('editor.rights'))}</span></label>
      <label class="dropzone" data-drop><input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-file>
        <b>📷 ${esc(t('editor.upload'))}</b><br><span class="hint">${esc(t('editor.uploadHint', { mb: store.state.config?.maxUploadMb || 3 }))}</span></label>
      <form class="row" data-url-form><input class="input" style="flex:1;min-width:220px" type="url" name="url" placeholder="https://… (${esc(t('editor.imageUrl'))})" required><button class="btn btn--ghost">${esc(t('common.add'))}</button></form>
    </section>
    <section class="stack"><h3>${esc(t('editor.socialPosts'))}</h3>
      <p class="muted">${esc(t('editor.socialPostsHint'))}</p>
      <form class="row" data-post-form><input class="input" style="flex:1;min-width:220px" type="url" name="url" placeholder="https://www.instagram.com/p/…" required><input class="input" style="flex:1;min-width:160px" name="caption" placeholder="${esc(t('editor.captionOpt'))}"><button class="btn">${esc(t('common.add'))}</button></form>
      <div class="grid grid-3">${posts.map((p) => `<div class="stack">${postPlaceholder(p)}<button class="btn btn--sm btn--danger" data-del-post="${p.id}">${esc(t('common.delete'))}</button></div>`).join('')}</div>
    </section></div>`;
  const rights = () => { if (!$('[data-rights]', el).checked) { toast(t('editor.rightsRequired'), 'error'); return false; } return true; };
  const upload = async (files) => {
    if (!rights()) return;
    for (const f of files) {
      try { await post(`/api/studios/${s.id}/photos`, { dataUrl: await fileToDataUrl(f), caption: f.name.replace(/\.\w+$/, ''), rightsConfirmed: true }); }
      catch (e) { toast(errMsg(e), 'error'); }
    }
    toast(t('common.saved')); reload();
  };
  const drop = $('[data-drop]', el);
  $('[data-file]', el).onchange = (e) => upload([...e.target.files]);
  ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('drag')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); upload([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))); });
  $('[data-url-form]', el).onsubmit = async (e) => { e.preventDefault(); if (!rights()) return; try { await post(`/api/studios/${s.id}/photos`, { url: e.target.url.value, rightsConfirmed: true }); reload(); } catch (er) { toast(errMsg(er), 'error'); } };
  $('[data-post-form]', el).onsubmit = async (e) => { e.preventDefault(); try { await post(`/api/studios/${s.id}/posts`, { url: e.target.url.value, caption: e.target.caption.value }); toast(t('common.saved')); reload(); } catch (er) { toast(errMsg(er), 'error'); } };
  on(el, 'click', '[data-del-photo]', async (e, b) => { if (await confirmBox(t('common.delete'), t('editor.confirmDeletePhoto'), t('common.delete'), true)) { await del(`/api/studios/${s.id}/photos/${b.dataset.delPhoto}`); reload(); } });
  on(el, 'click', '[data-cover]', async (e, b) => { const ids = [b.dataset.cover, ...photos.map((p) => p.id).filter((x) => x !== b.dataset.cover)]; await put(`/api/studios/${s.id}/photos/order`, { ids }); reload(); });
  on(el, 'click', '[data-del-post]', async (e, b) => { await del(`/api/studios/${s.id}/posts/${b.dataset.delPost}`); reload(); });
}

function scheduleTab(el, s, { reload }) {
  const t0 = todayKST(); const wd = [1, 2, 3, 4, 5, 6, 0];
  el.innerHTML = `<div class="stack-lg">
    ${s.bookingMode === 'request' ? `<div class="alert">${esc(t('editor.requestModeNote'))}</div>` : ''}
    <form class="card card--pad stack" data-f><h3>${esc(t('editor.addSlots'))}</h3>
      <div class="form-grid">${field('from', t('editor.from'), t0, { type: 'date' })}${field('days', t('editor.forDays'), 7, { type: 'number', attrs: 'min="1" max="60"' })}
        ${field('times', t('editor.times'), '07:00, 19:00', { hint: 'HH:MM, HH:MM' })}${field('capacity', t('editor.capacity'), 8, { type: 'number', attrs: 'min="1" max="200"' })}</div>
      <div class="row">${wd.map((d) => `<label class="check"><input type="checkbox" name="wd${d}" checked> ${esc(new Date(2024, 0, d === 0 ? 7 : d).toLocaleDateString(undefined, { weekday: 'short' }))}</label>`).join('')}</div>
      <div><button class="btn">${esc(t('editor.createSlots'))}</button></div></form>
    <section><h3>${esc(t('editor.upcoming'))} <span class="subtle">(${s.slots.length}, ${esc(t('editor.next14'))})</span></h3>
      <div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('common.date'))}</th><th>${esc(t('common.time'))}</th><th class="num">${esc(t('editor.booked'))}</th><th class="num">${esc(t('editor.capacity'))}</th><th></th></tr></thead><tbody>
      ${s.slots.map((x) => `<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(x.time)}</td><td class="num">${x.capacity - x.remaining}</td>
        <td class="num"><input class="input" style="width:80px;min-height:32px;padding:4px 8px" type="number" min="1" value="${x.capacity}" data-cap="${x.id}" aria-label="${esc(t('editor.capacity'))}"></td>
        <td><button class="btn btn--sm btn--danger" data-del-slot="${x.id}">${esc(t('common.delete'))}</button></td></tr>`).join('') || `<tr><td colspan="5" class="muted">${esc(t('editor.noSlots'))}</td></tr>`}
      </tbody></table></div></section></div>`;
  $('[data-f]', el).onsubmit = async (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    const dates = []; for (let i = 0; i < Number(d.days); i++) { const x = addDays(d.from, i); if (d['wd' + new Date(x + 'T00:00:00Z').getUTCDay()]) dates.push(x); }
    const times = d.times.split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.padStart(5, '0'));
    try { const r = await post(`/api/studios/${s.id}/slots`, { dates, times, capacity: Number(d.capacity) }); toast(t('editor.slotsCreated', { n: r.created })); reload(); } catch (er) { toast(errMsg(er), 'error'); }
  };
  on(el, 'change', '[data-cap]', async (e, i) => { try { await patch(`/api/studios/${s.id}/slots/${i.dataset.cap}`, { capacity: Number(i.value) }); toast(t('common.saved')); } catch (er) { toast(errMsg(er), 'error'); reload(); } });
  on(el, 'click', '[data-del-slot]', async (e, b) => { try { await del(`/api/studios/${s.id}/slots/${b.dataset.delSlot}`); reload(); } catch (er) { toast(errMsg(er), 'error'); } });
}

function noticesTab(el, s, { reload }) {
  el.innerHTML = `<div class="stack-lg"><form class="card card--pad stack" data-f><h3>${esc(t('editor.newNotice'))}</h3>
    ${field('title', t('common.title'), '', { attrs: 'required maxlength="120"' })}${field('body', t('common.body'), '', { type: 'textarea' })}
    <label class="check"><input type="checkbox" name="pinned"> ${esc(t('common.pinned'))}</label><div><button class="btn">${esc(t('common.add'))}</button></div></form>
    <div class="stack">${(s.notices || []).map((n) => `<div class="card card--pad"><div class="row row--between"><b>${n.pinned ? '📌 ' : ''}${esc(n.title)}</b><button class="btn btn--sm btn--danger" data-del="${n.id}">${esc(t('common.delete'))}</button></div><p class="muted mb-0">${esc(n.body)}</p><span class="subtle">${esc(fmtDT(n.createdAt))}</span></div>`).join('') || `<p class="muted">${esc(t('common.none'))}</p>`}</div></div>`;
  $('[data-f]', el).onsubmit = async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); await post(`/api/studios/${s.id}/notices`, { ...d, pinned: !!d.pinned }); toast(t('common.saved')); reload(); };
  on(el, 'click', '[data-del]', async (e, b) => { await del(`/api/studios/${s.id}/notices/${b.dataset.del}`); reload(); });
}

export async function bookingsTab(el, s, _ctx, fetcher) {
  let filter = '';
  const fetchRows = fetcher || ((f) => get(`/api/studios/${s.id}/bookings${f ? '?status=' + f : ''}`));
  const load = async () => {
    const rows = await fetchRows(filter);
    el.innerHTML = `<div class="stack"><div class="chips" role="group">${['', 'requested', 'confirmed', 'completed', 'cancelled'].map((f) => `<button class="chip" aria-pressed="${f === filter}" data-filter="${f}">${esc(f ? t('status.' + f) : t('common.all'))}</button>`).join('')}</div>
    <div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('booking.code'))}</th><th>${esc(t('common.date'))}</th><th>${esc(t('booking.guest'))}</th><th class="num">${esc(t('booking.guests'))}</th><th class="num">${esc(t('booking.total'))}</th><th>${esc(t('common.status'))}</th><th>${esc(t('common.actions'))}</th></tr></thead><tbody>
    ${rows.map((b) => `<tr><td><b>${esc(b.code)}</b><br><span class="subtle">${b.studioName ? esc(b.studioName) + ' · ' : ''}${esc(t('mode.' + b.mode))}</span></td><td>${esc(fmtDate(b.date))} ${esc(b.time)}</td>
      <td>${esc(b.contact.name)}<br><span class="subtle">${esc(b.contact.email)}${b.contact.phone ? ' · ' + esc(b.contact.phone) : ''} · ${esc(b.contact.country)}</span>${b.note ? `<br><span class="subtle">“${esc(b.note)}”</span>` : ''}</td>
      <td class="num">${b.guests}</td><td class="num">${krw(b.totalKRW)}</td><td>${statusBadge(b.status)}${b.confirmBy && b.status === 'requested' ? `<br><span class="subtle">${esc(t('booking.confirmBy'))} ${esc(fmtDT(b.confirmBy))}</span>` : ''}</td>
      <td><div class="row" style="gap:4px">${actions(b)}</div></td></tr>`).join('') || `<tr><td colspan="7" class="muted">${esc(t('common.none'))}</td></tr>`}
    </tbody></table></div></div>`;
  };
  const actions = (b) => ({
    requested: [['confirmed', 'booking.act.confirm', ''], ['declined', 'booking.act.decline', 'btn--danger']],
    confirmed: [['completed', 'booking.act.complete', 'btn--ghost'], ['no_show', 'booking.act.noShow', 'btn--ghost'], ['cancelled', 'booking.act.cancel', 'btn--danger']]
  }[b.status] || []).map(([st, k, cls]) => `<button class="btn btn--sm ${cls}" data-set="${st}" data-id="${b.id}">${esc(t(k))}</button>`).join('');
  on(el, 'click', '[data-filter]', (e, b) => { filter = b.dataset.filter; load(); });
  on(el, 'click', '[data-set]', async (e, b) => {
    if (['declined', 'cancelled'].includes(b.dataset.set) && !(await confirmBox(t('booking.act.' + (b.dataset.set === 'declined' ? 'decline' : 'cancel')), t('booking.confirmFullRefund'), t('common.confirm'), true))) return;
    try { await patch(`/api/bookings/${b.dataset.id}/status`, { status: b.dataset.set }); toast(t('common.saved')); load(); } catch (er) { toast(errMsg(er), 'error'); }
  });
  await load();
}

export function settlementTable(rows, { admin = false } = {}) {
  return `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('settle.month'))}</th>${admin ? `<th>${esc(t('settle.studio'))}</th>` : ''}<th class="num">${esc(t('settle.count'))}</th><th class="num">${esc(t('settle.gross'))}</th><th class="num">${esc(t('settle.commission'))}</th><th class="num">${esc(t('settle.payout'))}</th><th class="num">${esc(t('settle.upcoming'))}</th><th>${esc(t('common.status'))}</th>${admin ? '<th></th>' : ''}</tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.month)}</td>${admin ? `<td>${esc(r.studioName)}</td>` : ''}<td class="num">${r.bookings}</td><td class="num">${krw(r.grossKRW)}</td><td class="num">−${krw(r.commissionKRW)}</td><td class="num"><b>${krw(r.payoutKRW)}</b></td><td class="num subtle">${krw(r.upcomingKRW)}</td>
      <td>${statusBadge(r.status)}${r.paidAt ? `<br><span class="subtle">${esc(fmtDT(r.paidAt))}</span>` : ''}</td>${admin ? `<td>${r.status !== 'paid' && r.payoutKRW > 0 ? `<button class="btn btn--sm" data-pay="${esc(r.studioId)}|${esc(r.month)}">${esc(t('settle.markPaid'))}</button>` : ''}</td>` : ''}</tr>`).join('') || `<tr><td colspan="9" class="muted">${esc(t('common.none'))}</td></tr>`}
  </tbody></table></div><p class="hint mt-2">${esc(t('settle.note'))}</p>`;
}

async function settlementTab(el, s) {
  const rows = await get(`/api/studios/${s.id}/settlements`);
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  el.innerHTML = `<div class="grid grid-4"><div class="card kpi"><b>${krw(sum('payoutKRW'))}</b><span>${esc(t('settle.payoutTotal'))}</span></div><div class="card kpi"><b>${krw(sum('upcomingKRW'))}</b><span>${esc(t('settle.upcoming'))}</span></div><div class="card kpi"><b>${sum('bookings')}</b><span>${esc(t('settle.count'))}</span></div></div><div class="mt-4">${settlementTable(rows)}</div>`;
}

function adminTab(el, s, { reload, onDeleted }) {
  const sel = (name, opts, v) => `<label class="field"><span>${esc(t('editor.' + name))}</span><select class="input" name="${name}">${opts.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const se = s.seller || {};
  el.innerHTML = `<form class="stack-lg" data-f>
    <div class="form-grid">${sel('status', ['active', 'draft', 'hidden'].map((x) => [x, t('status.' + x)]), s.status)}
      ${sel('bookingMode', [['instant', t('mode.instant')], ['request', t('mode.request')]], s.bookingMode)}
      ${sel('sport', (store.state.config?.sports || []).map((x) => [x.id, x.icon + ' ' + (x.en)]), s.sport)}
      <label class="check" style="align-self:end"><input type="checkbox" name="sample" ${s.sample ? 'checked' : ''}> ${esc(t('common.sample'))}</label></div>
    <fieldset class="card card--pad"><legend class="label">${esc(t('editor.sellerInfo'))}</legend><p class="hint">${esc(t('editor.sellerHint'))}</p><div class="form-grid">
      ${field('seller.bizName', t('biz.name'), se.bizName)}${field('seller.owner', t('biz.ceo'), se.owner)}${field('seller.brn', t('biz.brn'), se.brn)}
      ${field('seller.ecommerceRegNo', t('biz.ecom'), se.ecommerceRegNo)}${field('seller.phone', t('biz.contact'), se.phone)}${field('seller.address', t('biz.address'), se.address)}</div></fieldset>
    <div class="row row--between"><button class="btn">${esc(t('common.save'))}</button><button type="button" class="btn btn--danger" data-delete>${esc(t('editor.deleteStudio'))}</button></div></form>`;
  $('[data-f]', el).onsubmit = (e) => { e.preventDefault(); saveForm(e.target, s, (d) => {
    const seller = {}; for (const k of Object.keys(d)) if (k.startsWith('seller.')) { seller[k.slice(7)] = d[k]; delete d[k]; }
    return { ...d, sample: !!d.sample, seller };
  }, reload); };
  $('[data-delete]', el).onclick = async () => { if (await confirmBox(t('editor.deleteStudio'), t('editor.confirmDeleteStudio'), t('common.delete'), true)) { await del(`/api/studios/${s.id}`); toast(t('common.deleted')); onDeleted?.(); } };
}
