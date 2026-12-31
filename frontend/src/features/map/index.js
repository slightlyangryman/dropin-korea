import { store } from '../../core/store.js';
import { esc, krw, sportOf } from '../../core/dom.js';

/**
 * 지도 어댑터 — provider 교체형
 *  leaflet : OpenStreetMap 타일, 키 불필요 (기본)
 *  google  : Google Maps JavaScript API (MAP_PROVIDER=google + GOOGLE_MAPS_API_KEY)
 * 공통 인터페이스: setMarkers(items, onClick) · setActive(id) · fit() · focus(id, zoom) · destroy()
 * 새 지도(카카오·네이버 등) 추가: providers 파일 하나 + PROVIDERS에 한 줄
 */
const PROVIDERS = { leaflet: () => import('./leaflet.js'), google: () => import('./google.js') };

export async function createMap(el, opts = {}) {
  const cfg = store.state.config?.map || {};
  const name = cfg.provider === 'google' && cfg.googleMapsApiKey ? 'google' : 'leaflet';
  try { return await (await PROVIDERS[name]()).create(el, { ...opts, cfg }); }
  catch (e) {
    console.warn('[map]', name, 'failed → fallback', e);
    if (name !== 'leaflet') return (await PROVIDERS.leaflet()).create(el, { ...opts, cfg });
    el.innerHTML = `<div class="map-error alert alert--warn">Map could not be loaded (${esc(e.message)}). The list still works.</div>`;
    return null;
  }
}

/** 커스텀 핀 — 종목 색상·아이콘·가격 */
export const pinHtml = (s, active = false, extraClass = '') => {
  const sp = sportOf(s.sport);
  return `<div class="pin ${extraClass} ${active ? 'is-active' : ''}" style="--c:${sp.color}" data-pin="${esc(s.id)}">${sp.icon} ${krw(s.priceKRW).replace('₩', '₩')}</div>`;
};
