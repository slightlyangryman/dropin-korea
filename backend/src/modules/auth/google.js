import { HttpError } from '../../core/http.js';

/**
 * Google Identity Services ID 토큰 검증 (외부 라이브러리 없이 tokeninfo 엔드포인트 사용)
 * 트래픽이 커지면 google-auth-library 의 로컬 JWT 검증으로 교체 권장.
 */
export async function verifyGoogleIdToken(idToken, clientId) {
  if (!clientId) throw new HttpError(503, 'google_not_configured', 'Google sign-in is not configured');
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
  if (!r.ok) throw new HttpError(401, 'google_invalid', 'Invalid Google credential');
  const p = await r.json();
  const ok = p.aud === clientId
    && ['accounts.google.com', 'https://accounts.google.com'].includes(p.iss)
    && String(p.email_verified) === 'true'
    && Number(p.exp) * 1000 > Date.now();
  if (!ok) throw new HttpError(401, 'google_invalid', 'Google credential could not be verified');
  return { sub: p.sub, email: String(p.email).toLowerCase(), name: p.name || p.email, picture: p.picture || '' };
}
