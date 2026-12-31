import { requireRole } from '../../core/auth.js';
import { notFound, bad } from '../../core/http.js';
import { str } from '../../core/util.js';

export const name = 'notices';
/** 사이트 공지사항 (서비스 공지, 약관 개정 공고 등) — 다국어 {en, ko} */
const i18n = (v, max) => ({ en: str(v?.en, max), ko: str(v?.ko, max) });

export function register(r, ctx) {
  const { db } = ctx;
  r.get('/api/notices', () => db.col('notices').slice().sort((a, b) => (b.pinned - a.pinned) || b.createdAt.localeCompare(a.createdAt)));
  r.post('/api/notices', requireRole('admin'), (req) => {
    if (!req.body.title?.en && !req.body.title?.ko) throw bad('missing_fields', 'title required');
    return db.insert('notices', { title: i18n(req.body.title, 150), body: i18n(req.body.body, 5000), pinned: !!req.body.pinned, category: str(req.body.category, 20) || 'service' });
  });
  r.delete('/api/notices/:id', requireRole('admin'), (req) => { if (!db.remove('notices', req.params.id)) throw notFound('notice'); return { ok: true }; });
}
