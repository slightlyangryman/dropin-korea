import { t, lang } from './i18n.js';
import { store } from './store.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
/** 이벤트 위임: on(root, 'click', '[data-act]', fn) */
export function on(root, type, sel, fn) {
  const h = (e) => { const el = e.target.closest(sel); if (el && root.contains(el)) fn(e, el); };
  root.addEventListener(type, h); return () => root.removeEventListener(type, h);
}

/* ───── formatting ───── */
export const krw = (n) => '₩' + Math.round(n || 0).toLocaleString('ko-KR');
export const usd = (n) => { const r = store.state.config?.fxKrwPerUsd || 1400; return '≈ $' + (n / r).toFixed(n / r < 10 ? 1 : 0); };
export const fmtDate = (d, opt = { month: 'short', day: 'numeric', weekday: 'short' }) => new Date(d + 'T00:00:00').toLocaleDateString(lang() === 'ko' ? 'ko-KR' : 'en-US', opt);
export const fmtDT = (iso) => new Date(iso).toLocaleString(lang() === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
export const todayKST = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
export const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const sportOf = (id) => store.state.config?.sports?.find((s) => s.id === id) || { icon: '🏃', color: '#12756A', en: id, ko: id };
export const sportName = (id) => { const s = sportOf(id); return s[lang()] || s.en; };
export const studioName = (s) => (lang() === 'ko' && s.nameKo ? s.nameKo : s.name);
export const todoMark = (v) => (/^\[.*\]$/.test(String(v)) ? `<span class="todo" title="${esc(t('legal.todo'))}">${esc(v)}</span>` : esc(v));

/* ───── toast ───── */
export function toast(msg, type = '') {
  const box = $('#toasts'); const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'toast--error' : ''}`; el.textContent = msg; box.append(el);
  setTimeout(() => el.remove(), 3800);
}
export const errMsg = (e) => (e?.data?.message || e?.message || t('common.error'));

/* ───── modal (native <dialog>) ───── */
export function modal({ title, body, actions = [] }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog'); d.className = 'modal';
    d.innerHTML = `<div class="modal__head"><h3 class="mb-0">${esc(title)}</h3><button class="icon-btn" data-v="" aria-label="${esc(t('common.close'))}">✕</button></div>
      <div class="modal__body">${body}</div>
      ${actions.length ? `<div class="modal__foot">${actions.map((a) => `<button class="btn ${a.cls || ''}" data-v="${esc(a.value)}">${esc(a.label)}</button>`).join('')}</div>` : ''}`;
    document.body.append(d); d.showModal();
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { d.close(b.dataset.v); } else if (e.target === d) d.close(''); });
    d.addEventListener('close', () => { const form = $('form', d); resolve({ value: d.returnValue, form: form ? Object.fromEntries(new FormData(form)) : null }); d.remove(); });
  });
}
export const confirmBox = async (title, body, okLabel = t('common.confirm'), danger = false) =>
  (await modal({ title, body: `<p>${esc(body)}</p>`, actions: [{ label: t('common.cancel'), value: '', cls: 'btn--ghost' }, { label: okLabel, value: 'ok', cls: danger ? 'btn--danger' : '' }] })).value === 'ok';

export const statusBadge = (s) => {
  const cls = { confirmed: 'badge--instant', completed: 'badge--brand', requested: 'badge--request', declined: 'badge--danger', cancelled: 'badge--danger', no_show: 'badge--warn', pending: 'badge--request', approved: 'badge--instant', rejected: 'badge--danger', paid: 'badge--instant', due: 'badge--warn', open: '' }[s] || '';
  return `<span class="badge ${cls}">${esc(t('status.' + s))}</span>`;
};
export const loading = () => `<div class="grid grid-3"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>`;
