/** SNS URL → 플랫폼 판별 (공식 임베드 방식으로 표시) */
export function detectPlatform(url) {
  let h; try { h = new URL(url).hostname.replace(/^www\.|^m\./, ''); } catch { return null; }
  if (/instagram\.com$/.test(h)) return 'instagram';
  if (/facebook\.com$|fb\.watch$/.test(h)) return 'facebook';
  if (/^(x|twitter)\.com$/.test(h)) return 'x';
  if (/naver\.(com|me)$/.test(h)) return 'naver';
  if (/youtube\.com$|youtu\.be$/.test(h)) return 'youtube';
  return null;
}
