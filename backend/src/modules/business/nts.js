/**
 * 국세청 사업자등록정보 진위확인·상태조회 (공공데이터포털, 무료)
 *  - validate: 번호 + 개업일자 + 대표자명 일치 여부 (valid "01" = 일치)
 *  - status:   계속(01)·휴업(02)·폐업(03)
 * 인증키는 서버에서만 사용 (브라우저 노출 금지)
 */
const BASE = 'https://api.odcloud.kr/api/nts-businessman/v1';

export async function ntsVerify({ brn, ownerName, openDate }, serviceKey) {
  if (!serviceKey) return { mode: 'skipped', reason: 'NTS_SERVICE_KEY not set' };
  const q = `?serviceKey=${encodeURIComponent(serviceKey)}`;
  try {
    const v = await fetch(`${BASE}/validate${q}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businesses: [{ b_no: brn, start_dt: openDate, p_nm: ownerName, p_nm2: '', b_nm: '', corp_no: '', b_sector: '', b_type: '', b_adr: '' }] })
    }).then((r) => r.json());
    const item = v?.data?.[0];
    const valid = item?.valid === '01';
    const st = item?.status || {};
    return { mode: 'nts', valid, statusCode: st.b_stt_cd || '', status: st.b_stt || '', taxType: st.tax_type || '', message: item?.valid_msg || '' };
  } catch (e) {
    return { mode: 'error', reason: e.message };
  }
}
