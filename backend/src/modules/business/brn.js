/** 사업자등록번호 10자리 검증번호(체크섬) 확인 — 오타·임의 번호 1차 차단 */
export function normalizeBrn(v) { return String(v || '').replace(/\D/g, ''); }
export function isValidBrn(v) {
  const d = normalizeBrn(v);
  if (d.length !== 10) return false;
  const w = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let s = 0;
  for (let i = 0; i < 9; i++) s += Number(d[i]) * w[i];
  s += Math.floor((Number(d[8]) * 5) / 10);
  return (10 - (s % 10)) % 10 === Number(d[9]);
}
export const formatBrn = (v) => normalizeBrn(v).replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3');
