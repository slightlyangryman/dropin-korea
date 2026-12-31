import { loadScript, loadCss } from '../../core/loader.js';
import { pinHtml } from './index.js';

const V = '1.9.4';
export async function create(el, { center = [37.5665, 126.978], zoom = 12 } = {}) {
  // 저장소에 포함된 vendor 사본을 먼저 사용 → 회사망·CDN 차단 환경에서도 지도 라이브러리 로드
  loadCss('vendor/leaflet/leaflet.css');
  await loadScript(['vendor/leaflet/leaflet.js', `https://unpkg.com/leaflet@${V}/dist/leaflet.js`, `https://cdn.jsdelivr.net/npm/leaflet@${V}/dist/leaflet.js`], { test: () => !!window.L });
  const L = window.L;
  if (el._leaflet_id) el._leaflet_id = null;
  const map = L.map(el, { zoomControl: true, attributionControl: true }).setView(center, zoom);
  let warned = false;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).on('tileerror', () => {
    if (warned) return; warned = true;
    const n = document.createElement('div'); n.className = 'alert alert--warn'; n.style.cssText = 'position:absolute;z-index:500;left:8px;right:8px;top:8px;font-size:.8rem';
    n.textContent = 'Map tiles failed to load (network/firewall). Pins and list still work.'; el.append(n);
  }).addTo(map);

  let markers = new Map(); let items = []; let activeId = null;
  const icon = (s, a) => L.divIcon({ html: pinHtml(s, a), className: '', iconSize: null });
  setTimeout(() => map.invalidateSize(), 50);
  return {
    setMarkers(list, onClick) {
      markers.forEach((m) => m.remove()); markers = new Map(); items = list;
      list.forEach((s) => { const m = L.marker([s.lat, s.lng], { icon: icon(s, s.id === activeId), riseOnHover: true }).addTo(map); m.on('click', () => onClick?.(s.id)); markers.set(s.id, m); });
    },
    setActive(id) {
      const prev = activeId; activeId = id;
      [prev, id].forEach((x) => { const s = items.find((i) => i.id === x); if (s && markers.get(x)) { markers.get(x).setIcon(icon(s, x === id)); markers.get(x).setZIndexOffset(x === id ? 1000 : 0); } });
    },
    fit() { if (items.length && map._loaded !== false) map.fitBounds(L.latLngBounds(items.map((s) => [s.lat, s.lng])), { padding: [40, 40], maxZoom: 14, animate: false }); },
    focus(id, z = 15) { const s = items.find((i) => i.id === id); if (s) map.setView([s.lat, s.lng], Math.max(map.getZoom(), z)); },
    resize() { map.invalidateSize(); },
    destroy() { try { map.stop(); map.off(); map.remove(); } catch {} }
  };
}
