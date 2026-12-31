import { get, post } from '../core/api.js';
import { store } from '../core/store.js';
import { t } from '../core/i18n.js';
import { esc, $, toast, errMsg, statusBadge, fmtDT, sportName } from '../core/dom.js';
import { navigate } from '../core/router.js';

/** 사업자 입점 신청: Google 로그인 → 사업자등록번호 검증(체크섬 + 국세청 API) → 관리자 승인 → 업체 관리 권한 부여 */
const fmtBrn = (v) => v.replace(/\D/g, '').slice(0, 10).replace(/^(\d{3})(\d{0,2})(\d{0,5}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join('-'));
function brnOk(v) { const d = v.replace(/\D/g, ''); if (d.length !== 10) return false; const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; let s = 0; for (let i = 0; i < 9; i++) s += +d[i] * w[i]; s += Math.floor((+d[8] * 5) / 10); return (10 - (s % 10)) % 10 === +d[9]; }

export default async function partnerApply(root) {
  if (!store.state.user) return navigate('/login?next=/partner/apply');
  const mine = await get('/api/business/applications/me');
  const pending = mine.find((a) => a.status === 'pending');
  const sports = store.state.config?.sports || [];
  const nts = store.state.config?.business?.ntsEnabled;
  root.innerHTML = `<div class="container page" style="max-width:820px"><div class="stack-lg">
    <div><span class="badge badge--brand">${esc(t('partner.kicker'))}</span><h1 class="mt-2">${esc(t('partner.applyTitle'))}</h1><p class="muted">${esc(t('partner.applyIntro'))}</p></div>
    <ol class="steps"><li class="done">${esc(t('partner.s1'))}</li><li aria-current="step">${esc(t('partner.s2'))}</li><li>${esc(t('partner.s3'))}</li><li>${esc(t('partner.s4'))}</li></ol>
    ${mine.length ? `<div class="card card--pad stack"><h3>${esc(t('account.applications'))}</h3>${mine.map((a) => `<div class="row row--between"><span>${esc(a.studioName)} · ${esc(a.bizName)}</span><span>${statusBadge(a.status)} <span class="subtle">${esc(fmtDT(a.createdAt))}</span></span></div>${a.note ? `<p class="subtle">${esc(a.note)}</p>` : ''}`).join('')}</div>` : ''}
    ${pending ? `<div class="alert">${esc(t('partner.pendingNote'))}</div>` : `
    <form class="stack-lg" data-f novalidate>
      <section class="card card--pad stack"><h2>${esc(t('partner.bizInfo'))}</h2>
        <div class="form-grid">
          <label class="field"><span>${esc(t('biz.brn'))} *</span><input class="input" name="brn" inputmode="numeric" placeholder="000-00-00000" required><small class="hint" data-brn-msg>${esc(t('partner.brnHint'))}</small></label>
          <label class="field"><span>${esc(t('biz.ceo'))} *</span><input class="input" name="ownerName" required><small class="hint">${esc(t('partner.ownerHint'))}</small></label>
          <label class="field"><span>${esc(t('partner.openDate'))} *</span><input class="input" type="date" name="openDate" required></label>
          <label class="field"><span>${esc(t('biz.name'))} *</span><input class="input" name="bizName" required></label>
          <label class="field"><span>${esc(t('biz.ecom'))}</span><input class="input" name="ecommerceRegNo" placeholder="제0000-서울강남-0000호"></label>
          <label class="field"><span>${esc(t('biz.contact'))} *</span><input class="input" type="tel" name="phone" required></label></div>
        <div class="row"><button type="button" class="btn btn--ghost btn--sm" data-verify>${esc(t('partner.verify'))}</button><span data-verify-msg class="subtle" aria-live="polite">${esc(nts ? t('partner.ntsOn') : t('partner.ntsOff'))}</span></div></section>
      <section class="card card--pad stack"><h2>${esc(t('partner.studioInfo'))}</h2>
        <div class="form-grid"><label class="field"><span>${esc(t('partner.studioName'))} *</span><input class="input" name="studioName" required></label>
          <label class="field"><span>${esc(t('explore.sport'))} *</span><select class="input" name="sport">${sports.map((s) => `<option value="${s.id}">${s.icon} ${esc(sportName(s.id))}</option>`).join('')}</select></label></div>
        <label class="field"><span>${esc(t('editor.address'))} *</span><input class="input" name="address" required></label>
        <label class="field"><span>${esc(t('partner.message'))}</span><textarea class="input" name="message" placeholder="${esc(t('partner.messagePh'))}"></textarea></label></section>
      <label class="check card card--pad"><input type="checkbox" name="agreePartnerTerms" required> <span><b>[${esc(t('common.required'))}]</b> ${esc(t('partner.agree'))} <a href="#/legal/partner" target="_blank">${esc(t('common.view'))}</a></span></label>
      <div data-err class="error-text" role="alert"></div>
      <button class="btn btn--lg">${esc(t('partner.submit'))}</button></form>`}
  </div></div>`;
  const f = $('[data-f]', root); if (!f) return;
  const msg = $('[data-brn-msg]', root);
  f.brn.oninput = () => { f.brn.value = fmtBrn(f.brn.value); const d = f.brn.value.replace(/\D/g, ''); msg.className = d.length === 10 ? (brnOk(d) ? 'hint' : 'error-text') : 'hint'; msg.textContent = d.length === 10 ? (brnOk(d) ? '✓ ' + t('partner.brnFormatOk') : t('partner.brnInvalid')) : t('partner.brnHint'); };
  $('[data-verify]', root).onclick = async () => {
    const out = $('[data-verify-msg]', root);
    try { const r = await post('/api/business/verify', { brn: f.brn.value, ownerName: f.ownerName.value, openDate: f.openDate.value });
      out.textContent = r.nts.mode === 'nts' ? (r.nts.valid ? `✓ ${t('partner.ntsValid')} (${r.nts.status || ''})` : `✕ ${t('partner.ntsInvalid')}`) : `✓ ${t('partner.checksumOnly')}`;
      out.className = r.nts.mode === 'nts' && !r.nts.valid ? 'error-text' : 'subtle';
    } catch (e) { out.textContent = errMsg(e); out.className = 'error-text'; }
  };
  f.onsubmit = async (e) => {
    e.preventDefault(); const err = $('[data-err]', root); err.textContent = '';
    const d = Object.fromEntries(new FormData(f));
    const req = ['brn', 'ownerName', 'openDate', 'bizName', 'phone', 'studioName', 'address'].filter((k) => !String(d[k] || '').trim());
    if (req.length) { err.textContent = t('partner.errRequired'); f[req[0]].focus(); return; }
    if (!brnOk(d.brn)) { err.textContent = t('partner.brnInvalid'); return; }
    if (!d.agreePartnerTerms) { err.textContent = t('checkout.errConsent'); return; }
    try { await post('/api/business/applications', { ...d, agreePartnerTerms: true }); toast(t('partner.submitted')); partnerApply(root); }
    catch (er) { err.textContent = errMsg(er); }
  };
}
