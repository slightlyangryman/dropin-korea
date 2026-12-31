import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * JSON 파일 저장소 — 개발/시범 운영용.
 * 운영 전환 시 같은 메서드(list/get/insert/update/remove)를 가진 Postgres/Supabase 어댑터로 교체.
 */
export class JsonStore {
  constructor(file) {
    this.file = file;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    this._timer = null;
  }
  get empty() { return !this.data; }
  reset(data) { this.data = data; this.flush(); }
  col(name) { return (this.data[name] ||= []); }
  list(name, pred = () => true) { return this.col(name).filter(pred); }
  find(name, pred) { return this.col(name).find(pred) || null; }
  get(name, id) { return this.find(name, (x) => x.id === id); }
  insert(name, obj) {
    const row = { id: obj.id || newId(name.slice(0, 2)), createdAt: new Date().toISOString(), ...obj };
    this.col(name).push(row); this.save(); return row;
  }
  update(name, id, patch) {
    const row = this.get(name, id); if (!row) return null;
    Object.assign(row, patch, { updatedAt: new Date().toISOString() }); this.save(); return row;
  }
  remove(name, id) {
    const c = this.col(name); const i = c.findIndex((x) => x.id === id);
    if (i < 0) return false; c.splice(i, 1); this.save(); return true;
  }
  save() { clearTimeout(this._timer); this._timer = setTimeout(() => this.flush(), 50); }
  flush() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
}

export const newId = (prefix = 'id') => `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
