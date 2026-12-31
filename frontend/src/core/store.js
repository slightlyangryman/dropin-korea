/** 전역 상태 (로그인 사용자·권한·공개 설정·언어) + 구독 */
const listeners = new Set();
export const store = {
  state: { user: null, grants: [], config: null, lang: localStorage.getItem('dk.lang') || null, token: localStorage.getItem('dk.token') || null },
  set(patch) { Object.assign(this.state, patch); listeners.forEach((fn) => fn(this.state)); },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  setSession(token, user) {
    token ? localStorage.setItem('dk.token', token) : localStorage.removeItem('dk.token');
    this.set({ token, user });
  },
  get isAdmin() { return this.state.user?.role === 'admin'; },
  get isPartner() { return this.state.user?.role === 'partner' || this.isAdmin; },
  hasModule(m) { return this.state.config?.modules?.includes(m); }
};
