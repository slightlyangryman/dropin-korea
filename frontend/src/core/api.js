import { APP_CONFIG } from '../config.js';
import { store } from './store.js';

export class ApiError extends Error { constructor(status, data) { super(data?.message || `HTTP ${status}`); this.status = status; this.data = data; } }

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (store.state.token) headers.Authorization = 'Bearer ' + store.state.token;
  let res;
  try { res = await fetch(APP_CONFIG.API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal }); }
  catch (e) { throw new ApiError(0, { error: 'network', message: 'Cannot reach the server. Is the backend running?' }); }
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (res.status === 401 && store.state.token) store.setSession(null, null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
export const get = (p, o) => api(p, o);
export const post = (p, body) => api(p, { method: 'POST', body });
export const patch = (p, body) => api(p, { method: 'PATCH', body });
export const put = (p, body) => api(p, { method: 'PUT', body });
export const del = (p, body) => api(p, { method: 'DELETE', body });
