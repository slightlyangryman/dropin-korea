import { HttpError } from './http.js';
import { requireAuth } from './auth.js';

/**
 * 권한 모델
 *  - role: customer | partner | admin  (admin = 전체 권한)
 *  - grants: 사업자(partner)에게 업체 단위로 부여하는 세부 scope
 */
export const SCOPES = {
  'studio.profile':  '업체 프로필·연락처·운영시간·SNS 링크 수정',
  'studio.pricing':  '1일권 가격·수업 시간 수정',
  'studio.media':    '사진 업로드·교체·삭제',
  'studio.schedule': '수업 일정(슬롯) 등록·수정',
  'studio.notices':  '업체 공지 등록·수정',
  'bookings.manage': '예약자 현황 조회·확정·거절·노쇼 처리',
  'settlement.view': '수익·정산 현황 조회'
};
export const ALL_SCOPES = Object.keys(SCOPES);

export function scopesFor(user, studioId, db) {
  if (!user) return [];
  if (user.role === 'admin') return ALL_SCOPES;
  const g = db.find('grants', (x) => x.userId === user.id && x.studioId === studioId);
  return g ? g.scopes : [];
}

export const can = (user, scope, studioId, db) => scopesFor(user, studioId, db).includes(scope);

/** route guard: studioId를 req.params[param] 에서 읽음 */
export const requireScope = (scope, param = 'id') => (req, ctx) => {
  requireAuth(req);
  if (!can(req.user, scope, req.params[param], ctx.db)) throw new HttpError(403, 'forbidden', `Missing permission: ${scope}`);
};
