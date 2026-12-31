/** 외부 스크립트/스타일 1회 로드 (+ 대체 CDN) */
const cache = new Map();
export function loadScript(urls, { test } = {}) {
  const list = Array.isArray(urls) ? urls : [urls]; const key = list[0];
  if (test && test()) return Promise.resolve();
  if (cache.has(key)) return cache.get(key);
  const p = list.reduce((prev, url) => prev.catch(() => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url; s.async = true; s.referrerPolicy = 'strict-origin-when-cross-origin';
    s.onload = () => (test && !test() ? rej(new Error('loaded but missing')) : res()); s.onerror = () => rej(new Error('failed: ' + url));
    document.head.append(s);
  })), Promise.reject(new Error('start')));
  cache.set(key, p); p.catch(() => cache.delete(key));
  return p;
}
export function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l);
}
