// npm test — 핵심 API 흐름 스모크 테스트 (임시 DB 사용, 실제 데이터 영향 없음)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { isValidBrn } from '../src/modules/business/brn.js';

const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://localhost:${PORT}`;
let proc;
const api = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json() };
};
const login = async (email, role) => (await api('/api/auth/dev-login', { method: 'POST', body: { email, role } })).data.token;

before(async () => {
  proc = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, DEV_LOGIN: 'true', NODE_ENV: 'test', DB_FILE: path.join(os.tmpdir(), `dk-test-${PORT}.json`) }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(BASE + '/api/health'); return; } catch { await new Promise((r) => setTimeout(r, 100)); } }
});
after(() => proc.kill());

test('BRN checksum', () => { assert.equal(isValidBrn('120-88-00767'), true); assert.equal(isValidBrn('1234567890'), false); });

test('public config & studios', async () => {
  const c = await api('/api/config'); assert.ok(c.data.modules.includes('bookings')); assert.ok(c.data.map.provider);
  const s = await api('/api/studios'); assert.equal(s.data.length, 14);
  assert.equal((await api('/api/studios?sport=boxing')).data.length, 2);
});

test('booking → partner confirm → settlement', async () => {
  const cust = await login('t1@example.com');
  const st = (await api('/api/studios/st_seoulflow')).data;
  const slot = st.slots.find((x) => x.remaining > 0 && new Date(`${x.date}T${x.time}:00+09:00`) > new Date(Date.now() + 864e5 * 1.1));
  const consents = { terms: 1, refund: 1, waiver: 1, privacy: 1, thirdParty: 1 };
  const noConsent = await api('/api/bookings', { method: 'POST', token: cust, body: { studioId: st.id, slotId: slot.id, name: 'T', email: 't1@example.com' } });
  assert.equal(noConsent.status, 400);
  const b = await api('/api/bookings', { method: 'POST', token: cust, body: { studioId: st.id, slotId: slot.id, name: 'T', email: 't1@example.com', guests: 2, consents } });
  assert.equal(b.status, 201); assert.equal(b.data.status, 'confirmed'); assert.equal(b.data.totalKRW, 70000);
  const partner = await login('partner@example.com');
  const list = await api('/api/studios/st_seoulflow/bookings', { token: partner }); assert.equal(list.status, 200); assert.equal(list.data.length, 1);
  const other = await api('/api/studios/st_itaewonbox/bookings', { token: partner }); assert.equal(other.status, 403);
  const upd = await api('/api/studios/st_seoulflow', { method: 'PATCH', token: partner, body: { priceKRW: 36000 } }); assert.equal(upd.data.priceKRW, 36000);
  const deny = await api('/api/studios/st_seoulflow', { method: 'PATCH', token: partner, body: { status: 'hidden' } }); assert.equal(deny.status, 400);
  const q = await api(`/api/bookings/${b.data.id}/refund-quote`, { token: cust }); assert.equal(q.data.rate, 1);
  const set = await api('/api/studios/st_seoulflow/settlements', { token: partner }); assert.equal(set.status, 200);
});

test('request booking (boxing) and admin approve partner application', async () => {
  const cust = await login('t2@example.com');
  const d = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  const consents = { terms: 1, refund: 1, waiver: 1, privacy: 1, thirdParty: 1 };
  const b = await api('/api/bookings', { method: 'POST', token: cust, body: { studioId: 'st_itaewonbox', date: d, time: '19:00', name: 'T2', email: 't2@example.com', consents } });
  assert.equal(b.data.status, 'requested'); assert.equal(b.data.payment.status, 'authorized');
  const admin = await login('admin@example.com');
  const conf = await api(`/api/bookings/${b.data.id}/status`, { method: 'PATCH', token: admin, body: { status: 'confirmed' } });
  assert.equal(conf.data.payment.status, 'paid');
  const owner = await login('owner@example.com');
  const bad = await api('/api/business/applications', { method: 'POST', token: owner, body: { brn: '1234567890' } }); assert.equal(bad.status, 400);
  const app = await api('/api/business/applications', { method: 'POST', token: owner, body: { brn: '120-88-00767', ownerName: '김대표', openDate: '2020-01-01', bizName: '테스트복싱', studioName: 'Test Boxing', sport: 'boxing', address: 'Seoul', phone: '010', agreePartnerTerms: true } });
  assert.equal(app.status, 201);
  const ap = await api(`/api/admin/applications/${app.data.id}/approve`, { method: 'POST', token: admin, body: {} });
  assert.equal(ap.data.status, 'approved');
  const me = await api('/api/auth/me', { token: owner }); assert.equal(me.data.user.role, 'partner'); assert.equal(me.data.grants.length, 1);
  const legal = await api('/api/legal/terms?lang=ko'); assert.match(legal.data.markdown, /통신판매중개자/);
});
