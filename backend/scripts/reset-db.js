import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const f = path.join(dir, '..', 'data', 'db.json');
if (fs.existsSync(f)) fs.unlinkSync(f);
console.log('db.json 삭제 완료 — 서버를 다시 시작하면 샘플 데이터로 재생성됩니다.');
