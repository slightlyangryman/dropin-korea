import { store } from './store.js';
import { APP_CONFIG } from '../config.js';
import en from '../i18n/en.js';
import ko from '../i18n/ko.js';
const DICTS = { en, ko };

export function initLang() {
  const lang = store.state.lang || (navigator.language?.startsWith('ko') ? 'ko' : APP_CONFIG.DEFAULT_LANG);
  setLang(lang, false);
}
export function setLang(lang, notify = true) {
  localStorage.setItem('dk.lang', lang); document.documentElement.lang = lang;
  notify ? store.set({ lang }) : (store.state.lang = lang);
}
export const lang = () => store.state.lang || 'en';
/** t('key', {n: 1}) — 없는 키는 영어 → 키 이름 순으로 대체 */
export function t(key, vars) {
  let s = DICTS[lang()]?.[key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return s;
}
/** {en, ko} 형태의 다국어 필드 선택 */
export const tx = (o) => (o && typeof o === 'object' ? o[lang()] || o.en || o.ko || '' : o || '');
