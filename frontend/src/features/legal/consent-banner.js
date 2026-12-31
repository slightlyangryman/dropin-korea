import { t } from '../../core/i18n.js';
import { esc } from '../../core/dom.js';
/** 저장소·외부 콘텐츠 이용 고지 (광고 추적 쿠키 미사용 → 고지형 배너) */
export function showConsentBanner() {
  if (localStorage.getItem('dk.notice.v1')) return;
  const el = document.createElement('div'); el.className = 'consent card card--pad'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', t('consent.title'));
  el.innerHTML = `<p class="mb-0"><b>${esc(t('consent.title'))}</b></p><p class="muted">${esc(t('consent.body'))} <a href="#/legal/privacy">${esc(t('legal.privacy'))}</a></p>
    <button class="btn btn--sm" type="button">${esc(t('common.ok'))}</button>`;
  el.querySelector('button').onclick = () => { localStorage.setItem('dk.notice.v1', new Date().toISOString()); el.remove(); };
  document.body.append(el);
}
