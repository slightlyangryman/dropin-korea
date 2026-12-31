import { esc, krw, usd, sportOf, sportName, studioName } from '../core/dom.js';
import { t } from '../core/i18n.js';

export const modeBadge = (mode) => mode === 'instant'
  ? `<span class="badge badge--instant">⚡ ${esc(t('mode.instant'))}</span>`
  : `<span class="badge badge--request">🤝 ${esc(t('mode.request'))}</span>`;

export function cover(s, big = false, img = s.cover || s.photos?.[0]?.url) {
  const sp = sportOf(s.sport);
  return `<div class="cover" style="--c:${sp.color}">${img ? `<img src="${esc(img)}" alt="${esc(studioName(s))}" loading="lazy">` : `<span aria-hidden="true">${sp.icon}</span>`}
    ${big ? '' : modeBadge(s.bookingMode)}${s.sample ? `<span class="sample">${esc(t('common.sample'))}</span>` : ''}</div>`;
}

export function studioCard(s) {
  return `<a class="card studio-card" href="#/studio/${esc(s.id)}" data-card="${esc(s.id)}">
    ${cover(s)}
    <div class="card__body stack" style="--gap:6px">
      <div class="row row--between"><h3>${esc(studioName(s))}</h3></div>
      <div class="subtle">${esc(sportName(s.sport))} · ${esc(s.district)}, ${esc(s.city)}</div>
      <div class="row row--between"><span class="price">${krw(s.priceKRW)} <small>${usd(s.priceKRW)}</small></span>
      <span class="subtle">${(s.languages || []).map((l) => l.toUpperCase()).join(' · ')}</span></div>
    </div></a>`;
}
