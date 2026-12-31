import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { requireScope } from '../../core/rbac.js';
import { bad, notFound } from '../../core/http.js';
import { str, httpUrl } from '../../core/util.js';

export const name = 'media';
/**
 * 사진 관리 — 직접 업로드(dataURL) 또는 외부 이미지 URL 등록
 * 운영 전환 시 saveFile()만 S3/Cloudflare R2/Supabase Storage 업로드로 교체
 */
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function saveFile(ctx, studioId, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl || '');
  if (!m) throw bad('invalid_image', 'JPG/PNG/WEBP 이미지만 업로드할 수 있습니다.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > ctx.cfg.maxUploadMb * 1024 * 1024) throw bad('too_large', `최대 ${ctx.cfg.maxUploadMb}MB`);
  const dir = path.join(ctx.paths.uploads, studioId); fs.mkdirSync(dir, { recursive: true });
  const file = `${crypto.randomBytes(8).toString('hex')}.${TYPES[m[1]]}`;
  fs.writeFileSync(path.join(dir, file), buf);
  return `/uploads/${studioId}/${file}`;
}

export function register(r, ctx) {
  const { db } = ctx;
  r.post('/api/studios/:id/photos', requireScope('studio.media'), (req) => {
    const s = db.get('studios', req.params.id); if (!s) throw notFound('studio');
    if (!req.body.rightsConfirmed) throw bad('rights_required', '사진 사용 권한 확인이 필요합니다.');
    let url, source;
    if (req.body.dataUrl) { url = saveFile(ctx, s.id, req.body.dataUrl); source = 'upload'; }
    else if (req.body.url) { url = httpUrl(req.body.url); source = 'url'; if (!url) throw bad('invalid_url'); }
    else throw bad('missing_fields', 'dataUrl or url required');
    const photo = { id: 'ph_' + crypto.randomBytes(4).toString('hex'), url, source, caption: str(req.body.caption, 120), addedBy: req.user.id, addedAt: new Date().toISOString() };
    db.update('studios', s.id, { photos: [...(s.photos || []), photo] });
    return photo;
  });
  // 순서 변경(대표 사진 지정) — ids 배열 순서대로
  r.put('/api/studios/:id/photos/order', requireScope('studio.media'), (req) => {
    const s = db.get('studios', req.params.id); const ids = req.body.ids || [];
    const sorted = [...(s.photos || [])].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    db.update('studios', s.id, { photos: sorted }); return sorted;
  });
  r.delete('/api/studios/:id/photos/:pid', requireScope('studio.media'), (req) => {
    const s = db.get('studios', req.params.id); const ph = (s.photos || []).find((p) => p.id === req.params.pid);
    if (!ph) throw notFound('photo');
    if (ph.source === 'upload') { const f = path.join(ctx.paths.uploads, ph.url.replace('/uploads/', '')); if (fs.existsSync(f)) fs.unlinkSync(f); }
    db.update('studios', s.id, { photos: s.photos.filter((p) => p.id !== ph.id) }); return { ok: true };
  });
}
