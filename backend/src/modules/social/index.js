import { requireScope } from '../../core/rbac.js';
import { bad, notFound } from '../../core/http.js';
import { httpUrl, str } from '../../core/util.js';
import { detectPlatform } from './detect.js';

export const name = 'social';
/**
 * SNS 게시물 연동
 *  - 기본: 업체가 게시물 URL을 등록 → 프론트에서 각 플랫폼 "공식 임베드"로 표시 (토큰 불필요, 원본 저작권·삭제 반영)
 *  - 확장: providers/ 에 Instagram Graph API 등 토큰 기반 자동 동기화 추가 가능
 *  - 스크래핑(무단 수집)은 각 플랫폼 약관 위반 소지 → 사용하지 않음
 */
export const publicConfig = () => ({ social: { platforms: ['instagram', 'facebook', 'x', 'naver', 'youtube'] } });

export function register(r, ctx) {
  const { db } = ctx;
  r.post('/api/studios/:id/posts', requireScope('studio.media'), (req) => {
    const s = db.get('studios', req.params.id); if (!s) throw notFound('studio');
    const url = httpUrl(req.body.url); const platform = url && detectPlatform(url);
    if (!platform) throw bad('unsupported_url', 'Instagram·Facebook·X·Naver·YouTube 게시물 URL만 등록할 수 있습니다.');
    const post = { id: 'po_' + Date.now().toString(36), url, platform, caption: str(req.body.caption, 200), addedAt: new Date().toISOString() };
    db.update('studios', s.id, { posts: [post, ...(s.posts || [])].slice(0, 30) }); return post;
  });
  r.delete('/api/studios/:id/posts/:pid', requireScope('studio.media'), (req) => {
    const s = db.get('studios', req.params.id);
    db.update('studios', s.id, { posts: (s.posts || []).filter((p) => p.id !== req.params.pid) }); return { ok: true };
  });
}
