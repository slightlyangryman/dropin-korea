import { loadScript } from '../../core/loader.js';
import { post } from '../../core/api.js';
import { store } from '../../core/store.js';
import { lang } from '../../core/i18n.js';

/** Google 계정 로그인 (Google Identity Services) → 백엔드에서 ID 토큰 검증 → 최초 로그인 시 자동 회원가입 */
export async function renderGoogleButton(el, onDone, onError) {
  const clientId = store.state.config?.auth?.googleClientId;
  if (!clientId) return false;
  await loadScript('https://accounts.google.com/gsi/client', { test: () => !!window.google?.accounts?.id });
  window.google.accounts.id.initialize({
    client_id: clientId, ux_mode: 'popup', auto_select: false,
    callback: async ({ credential }) => {
      try { const r = await post('/api/auth/google', { credential }); store.setSession(r.token, r.user); onDone?.(r.user); }
      catch (e) { onError?.(e); }
    }
  });
  window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 300, locale: lang() });
  return true;
}
export function googleSignOut() { try { window.google?.accounts?.id?.disableAutoSelect(); } catch {} }
