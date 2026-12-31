import fs from 'node:fs';
import path from 'node:path';
import { notFound } from '../../core/http.js';

export const name = 'legal';
/**
 * 법률 고지 문서 — content/legal/<doc>.<lang>.md
 * 사업자 정보 — content/company.json (푸터·고지에 자동 반영)
 * 문서 개정 시: 파일 수정 + content/legal/versions.json 업데이트 + 공지사항(notices)으로 사전 공고
 */
export const DOCS = ['terms', 'privacy', 'refund', 'partner', 'safety', 'location'];

export const publicConfig = (ctx) => {
  const f = path.join(ctx.paths.content, 'company.json');
  return { company: fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, legalDocs: DOCS };
};

export function register(r, ctx) {
  r.get('/api/legal/:doc', (req) => {
    const { doc } = req.params; const lang = req.query.lang === 'ko' ? 'ko' : 'en';
    if (!DOCS.includes(doc)) throw notFound('document');
    const dir = path.join(ctx.paths.content, 'legal');
    const file = [path.join(dir, `${doc}.${lang}.md`), path.join(dir, `${doc}.ko.md`)].find((f) => fs.existsSync(f));
    if (!file) throw notFound('document');
    const versions = JSON.parse(fs.readFileSync(path.join(dir, 'versions.json'), 'utf8'));
    const company = publicConfig(ctx).company;
    const md = fs.readFileSync(file, 'utf8').replace(/\{\{(\w+(?:\.\w+)?)\}\}/g, (_, k) => k.split('.').reduce((o, x) => o?.[x], { company, version: versions[doc] }) ?? `[${k}]`);
    return { doc, lang: file.endsWith('.ko.md') ? 'ko' : lang, version: versions[doc], markdown: md };
  });
}
