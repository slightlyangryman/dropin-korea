/**
 * 화면(라우트) 레지스트리 — 화면 추가/제거는 여기 한 줄
 *  auth: 'user' | 'partner' | 'admin'  (로그인/권한 필요)
 *  module: 백엔드 모듈이 꺼져 있으면 404 처리
 */
export const ROUTES = [
  { path: '/', load: () => import('./pages/home.js') },
  { path: '/explore', load: () => import('./pages/explore.js') },
  { path: '/studio/:id', load: () => import('./pages/studio.js') },
  { path: '/checkout/:id', load: () => import('./pages/checkout.js'), auth: 'user', module: 'bookings' },
  { path: '/me/bookings', load: () => import('./pages/my-bookings.js'), auth: 'user', module: 'bookings' },
  { path: '/me/account', load: () => import('./pages/account.js'), auth: 'user' },
  { path: '/login', load: () => import('./pages/login.js') },
  { path: '/partner/apply', load: () => import('./pages/partner-apply.js'), auth: 'user', module: 'business' },
  { path: '/partner', load: () => import('./pages/partner.js'), auth: 'partner' },
  { path: '/partner/studio/:id', load: () => import('./pages/partner.js'), auth: 'partner' },
  { path: '/admin', load: () => import('./pages/admin.js'), auth: 'admin', module: 'admin' },
  { path: '/admin/studio/:id', load: () => import('./pages/admin.js'), auth: 'admin', module: 'admin' },
  { path: '/admin/:tab', load: () => import('./pages/admin.js'), auth: 'admin', module: 'admin' },
  { path: '/legal/:doc', load: () => import('./pages/legal.js'), module: 'legal' },
  { path: '/notices', load: () => import('./pages/notices.js'), module: 'notices' },
  { path: '*', load: () => import('./pages/not-found.js') }
];
