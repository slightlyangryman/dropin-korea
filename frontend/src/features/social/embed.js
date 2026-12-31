import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { loadScript } from '../../core/loader.js';

/**
 * SNS 게시물 표시 — 각 플랫폼 "공식 임베드" 사용 (토큰 불필요)
 * 개인정보·성능 보호를 위해 사용자가 [불러오기]를 누를 때만 외부 스크립트 로드 (click-to-load)
 */
export const PLATFORM = {
  instagram: { label: 'Instagram', icon: '📸' }, facebook: { label: 'Facebook', icon: '📘' },
  x: { label: 'X', icon: '𝕏' }, naver: { label: 'NAVER', icon: '🟩' }, youtube: { label: 'YouTube', icon: '▶️' },
  website: { label: 'Website', icon: '🌐' }, kakao: { label: 'KakaoTalk', icon: '💬' }
};

export function postPlaceholder(p) {
  const pf = PLATFORM[p.platform] || { label: p.platform, icon: '🔗' };
  if (p.platform === 'naver') {
    return `<div class="embed-box"><b>${pf.icon} ${esc(pf.label)}</b><span class="muted">${esc(p.caption || t('social.naverNote'))}</span>
      <a class="btn btn--ghost btn--sm" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(t('social.openOn', { p: pf.label }))} ↗</a></div>`;
  }
  return `<div class="embed-box" data-embed="${esc(p.platform)}" data-url="${esc(p.url)}">
    <b>${pf.icon} ${esc(pf.label)}</b>${p.caption ? `<span class="muted">${esc(p.caption)}</span>` : ''}
    <div class="row"><button type="button" class="btn btn--sm" data-load-embed>${esc(t('social.load', { p: pf.label }))}</button>
    <a class="btn btn--ghost btn--sm" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(t('social.openOn', { p: pf.label }))} ↗</a></div>
    <span class="hint">${esc(t('social.privacy', { p: pf.label }))}</span></div>`;
}

export async function loadEmbed(box) {
  const { embed, url } = box.dataset; const enc = encodeURIComponent(url);
  if (embed === 'instagram') {
    box.innerHTML = `<blockquote class="instagram-media" data-instgrm-permalink="${esc(url)}" data-instgrm-version="14" style="width:100%;margin:0"><a href="${esc(url)}" target="_blank" rel="noopener">Instagram</a></blockquote>`;
    await loadScript('https://www.instagram.com/embed.js'); window.instgrm?.Embeds?.process();
  } else if (embed === 'x') {
    box.innerHTML = `<blockquote class="twitter-tweet"><a href="${esc(url.replace('://x.com', '://twitter.com'))}"></a></blockquote>`;
    await loadScript('https://platform.twitter.com/widgets.js'); window.twttr?.widgets?.load(box);
  } else if (embed === 'facebook') {
    const kind = /\/videos?\/|fb\.watch/.test(url) ? 'video' : 'post';
    box.innerHTML = `<iframe src="https://www.facebook.com/plugins/${kind}.php?href=${enc}&show_text=true&width=500" loading="lazy" allow="encrypted-media; picture-in-picture" title="Facebook post"></iframe>`;
  } else if (embed === 'youtube') {
    const id = (url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
    box.innerHTML = id ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}" loading="lazy" allowfullscreen title="YouTube video" style="aspect-ratio:16/9;min-height:0"></iframe>` : '';
  }
}

export const socialLinks = (social = {}) => Object.entries(social).filter(([, v]) => v)
  .map(([k, v]) => `<a class="btn btn--ghost btn--sm" href="${esc(v)}" target="_blank" rel="noopener">${PLATFORM[k]?.icon || '🔗'} ${esc(PLATFORM[k]?.label || k)}</a>`).join('');
