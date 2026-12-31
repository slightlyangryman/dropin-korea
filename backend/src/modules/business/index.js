import { requireAuth } from '../../core/auth.js';
import { bad, rateLimit } from '../../core/http.js';
import { str, requireFields } from '../../core/util.js';
import { isValidBrn, normalizeBrn, formatBrn } from './brn.js';
import { ntsVerify } from './nts.js';

export const name = 'business';
export const publicConfig = (ctx) => ({ business: { ntsEnabled: !!ctx.cfg.ntsServiceKey } });

export function register(r, ctx) {
  const { db, cfg } = ctx;
  const limit = rateLimit('biz', 20, 60_000);

  async function verify(body) {
    const brn = normalizeBrn(body.brn);
    if (!isValidBrn(brn)) throw bad('invalid_brn', '사업자등록번호 형식/검증번호가 올바르지 않습니다.');
    const openDate = String(body.openDate || '').replace(/\D/g, '');
    const nts = await ntsVerify({ brn, ownerName: str(body.ownerName, 60), openDate }, cfg.ntsServiceKey);
    return { brn, brnFormatted: formatBrn(brn), checksum: true, nts };
  }

  // 1) 가입 전 실시간 확인 (폼에서 호출)
  r.post('/api/business/verify', requireAuth, limit, async (req) => {
    requireFields(req.body, ['brn']);
    return verify(req.body);
  });

  // 2) 사업자 입점 신청 → 관리자 승인 대기
  r.post('/api/business/applications', requireAuth, limit, async (req) => {
    const b = req.body;
    requireFields(b, ['brn', 'ownerName', 'openDate', 'bizName', 'studioName', 'sport', 'address', 'phone']);
    if (!b.agreePartnerTerms) throw bad('consent_required', '입점 약관 동의가 필요합니다.');
    const v = await verify(b);
    if (v.nts.mode === 'nts' && !v.nts.valid) throw bad('nts_mismatch', '국세청 정보와 일치하지 않습니다. 사업자등록증 기준으로 입력해 주세요.', { nts: v.nts });
    if (db.find('applications', (a) => a.brn === v.brn && a.status === 'pending')) throw bad('duplicate', '이미 심사 중인 신청이 있습니다.');
    return db.insert('applications', {
      userId: req.user.id, email: req.user.email, status: 'pending',
      brn: v.brn, ownerName: str(b.ownerName, 60), openDate: String(b.openDate).replace(/\D/g, ''), bizName: str(b.bizName, 80),
      ecommerceRegNo: str(b.ecommerceRegNo, 40), phone: str(b.phone, 30), studioName: str(b.studioName, 80), sport: str(b.sport, 20),
      address: str(b.address, 200), message: str(b.message, 1000), verification: { checksum: true, nts: v.nts },
      consents: { partnerTerms: true, at: new Date().toISOString() }
    });
  });

  r.get('/api/business/applications/me', requireAuth, (req) => db.list('applications', (a) => a.userId === req.user.id));
}
