/**
 * 프론트엔드 설정
 *  API_BASE: 백엔드 주소. 같은 서버에서 서빙하면 '' (기본)
 *            GitHub Pages 등에 프론트만 올리면 'https://api.your-domain.com' 처럼 지정
 *  나머지 설정(지도 제공자, Google Client ID, 수수료 등)은 백엔드 /api/config 에서 받아옴
 */
export const APP_CONFIG = {
  API_BASE: window.DK_API_BASE ?? '',
  DEFAULT_LANG: 'en',
  LANGS: [{ id: 'en', label: 'English' }, { id: 'ko', label: '한국어' }]
};
