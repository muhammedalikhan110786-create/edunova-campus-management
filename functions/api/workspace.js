import { json, sameOrigin, currentUser, tooMany, addAttempt, now, methodNotAllowed } from '../../_lib/auth.js';

// Cloud copy of a School admin's demo workspace (one JSON document per account).
const MAX_BYTES = 400000, MAX_ITEMS = 2000, MAX_STR = 1000;
const ARRAYS = ['students', 'teachers', 'attendance', 'fees', 'results', 'notices'];
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const okVal = (v) => v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= MAX_STR);
const okRecord = (o, maxKeys) => isObj(o) && Object.keys(o).length <= maxKeys && Object.values(o).every(okVal);

function clean(b) {
  if (!isObj(b) || !okRecord(b.institution, 20)) return null;
  const out = { institution: b.institution };
  for (const k of ARRAYS) {
    const a = b[k];
    if (!Array.isArray(a) || a.length > MAX_ITEMS || !a.every((r) => okRecord(r, 30))) return null;
    out[k] = a;
  }
  return out;
}
async function admin(request, env) {
  if (!env.DB) return { res: json({ error: 'Accounts are temporarily unavailable.' }, 503) };
  const u = await currentUser(request, env.DB);
  if (!u) return { res: json({ error: 'Please sign in.' }, 401) };
  if (u.role !== 'admin') return { res: json({ error: 'Only School admin accounts can save a workspace.' }, 403) };
  return { u };
}

export async function onRequestGet({ request, env }) {
  const { u, res } = await admin(request, env);
  if (res) return res;
  const row = await env.DB.prepare('SELECT data,updated_at FROM workspaces WHERE user_id=?').bind(u.id).first();
  if (!row) return json({ data: null });
  let data = null;
  try { data = JSON.parse(row.data); } catch (e) { /* corrupted: treat as empty */ }
  return json({ data, updated_at: row.updated_at });
}

export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Request blocked.' }, 403);
  const { u, res } = await admin(request, env);
  if (res) return res;
  if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'Invalid request.' }, 400);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BYTES) return json({ error: 'Workspace is too large to save.' }, 413);
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'Workspace is too large to save.' }, 413);
  let body; try { body = JSON.parse(text); } catch (e) { return json({ error: 'Invalid request.' }, 400); }
  const data = clean(body);
  if (!data) return json({ error: 'Workspace data is invalid.' }, 400);

  const key = 'ws:' + u.id;
  if (await tooMany(env.DB, key, 300, 3600)) return json({ error: 'Too many saves. Please slow down.' }, 429);
  await addAttempt(env.DB, key);
  const t = now();
  await env.DB.prepare('INSERT INTO workspaces(user_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at')
    .bind(u.id, JSON.stringify(data), t).run();
  return json({ ok: true, updated_at: t });
}
export const onRequest = () => methodNotAllowed();
