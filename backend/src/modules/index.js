/**
 * 모듈 레지스트리
 *  - 기능 추가: src/modules/<name>/index.js 생성 → 아래 MODULES에 등록 → ENABLED_MODULES에 이름 추가
 *  - 기능 제거: ENABLED_MODULES에서 빼면 OFF, 완전 삭제는 폴더 + 아래 한 줄 삭제
 * 각 모듈은 { name, register(router, ctx), publicConfig?(ctx) } 형태
 */
const MODULES = {
  auth:        () => import('./auth/index.js'),
  business:    () => import('./business/index.js'),
  studios:     () => import('./studios/index.js'),
  media:       () => import('./media/index.js'),
  bookings:    () => import('./bookings/index.js'),
  payments:    () => import('./payments/index.js'),
  settlements: () => import('./settlements/index.js'),
  admin:       () => import('./admin/index.js'),
  legal:       () => import('./legal/index.js'),
  notices:     () => import('./notices/index.js'),
  social:      () => import('./social/index.js')
};

export async function loadModules(router, ctx) {
  const loaded = []; const publicParts = [];
  for (const name of ctx.cfg.enabledModules) {
    if (!MODULES[name]) { console.warn(`  ⚠ unknown module: ${name}`); continue; }
    const mod = await MODULES[name]();
    mod.register(router, ctx);
    if (mod.publicConfig) publicParts.push(mod.publicConfig);
    loaded.push(name);
  }
  ctx.modules = loaded;
  // 프론트엔드가 시작 시 읽는 공개 설정 (비밀값 금지)
  router.get('/api/config', () => {
    const base = { modules: loaded, fxKrwPerUsd: ctx.cfg.fxKrwPerUsd, commissionRate: ctx.cfg.commissionRate, requestConfirmHours: ctx.cfg.requestConfirmHours, refundRules: ctx.cfg.refundRules, maxUploadMb: ctx.cfg.maxUploadMb, sports: ctx.db.col('sports') };
    return publicParts.reduce((acc, fn) => ({ ...acc, ...fn(ctx) }), base);
  });
  return loaded;
}
