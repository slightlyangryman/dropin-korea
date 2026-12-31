import { loadScript } from '../../core/loader.js';
import { pinHtml } from './index.js';

/** Google Maps JavaScript API (Advanced Markers). 월 무료 사용량 초과 시 과금 — 콘솔에서 할당량 제한 설정 권장 */
export async function create(el, { center = [37.5665, 126.978], zoom = 12, cfg }) {
  if (!window.google?.maps?.Map) {
    await new Promise((res, rej) => {
      window.__dkGmInit = res;
      loadScript(`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.googleMapsApiKey)}&v=weekly&libraries=marker&loading=async&callback=__dkGmInit`).catch(rej);
      setTimeout(() => rej(new Error('Google Maps timeout')), 10000);
    });
  }
  const g = window.google.maps;
  const map = new g.Map(el, { center: { lat: center[0], lng: center[1] }, zoom, mapId: cfg.googleMapId || 'DEMO_MAP_ID', clickableIcons: false, streetViewControl: false, mapTypeControl: false });
  let markers = new Map(); let items = []; let activeId = null;
  const node = (s, a) => { const d = document.createElement('div'); d.innerHTML = pinHtml(s, a, 'gm-pin'); return d.firstElementChild; };
  return {
    setMarkers(list, onClick) {
      markers.forEach((m) => (m.map = null)); markers = new Map(); items = list;
      list.forEach((s) => { const m = new g.marker.AdvancedMarkerElement({ map, position: { lat: s.lat, lng: s.lng }, content: node(s, s.id === activeId), title: s.name }); m.addListener('click', () => onClick?.(s.id)); markers.set(s.id, m); });
    },
    setActive(id) {
      const prev = activeId; activeId = id;
      [prev, id].forEach((x) => { const s = items.find((i) => i.id === x); const m = markers.get(x); if (s && m) { m.content = node(s, x === id); m.zIndex = x === id ? 1000 : 0; } });
    },
    fit() { if (!items.length) return; const b = new g.LatLngBounds(); items.forEach((s) => b.extend({ lat: s.lat, lng: s.lng })); map.fitBounds(b, 40); if (items.length === 1) map.setZoom(15); },
    focus(id, z = 15) { const s = items.find((i) => i.id === id); if (s) { map.panTo({ lat: s.lat, lng: s.lng }); if (map.getZoom() < z) map.setZoom(z); } },
    resize() {}, destroy() { markers.forEach((m) => (m.map = null)); el.innerHTML = ''; }
  };
}
