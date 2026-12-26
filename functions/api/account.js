import { json, sameOrigin, readJson, currentUser, verifyPassword, tooMany, addAttempt, cookie, methodNotAllowed } from '../../_lib/auth.js';

// Permanently delete the signed-in account (password required)
export async function onRequestDelete({ request, env }) {
  const db = env.DB;
  if (!db) return json({ error: 'Accounts are temporarily unavailable.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Request blocked.' }, 403);
  const u = await currentUser(request, db);
  if (!u) return json({ error: 'Please sign in again.' }, 401);
  const b = await readJson(request);
  const pw = String((b && b.password) || '');
  if (!pw || pw.length > 128) return json({ error: 'Enter your password to confirm.', field: 'password' }, 400);
  const key = 'del:' + u.id;
  if (await tooMany(db, key, 5, 900)) return json({ error: 'Too many attempts. Please wait 15 minutes.' }, 429);
  const row = await db.prepare('SELECT pw_hash,salt,iters FROM users WHERE id=?').bind(u.id).first();
  if (!row || !(await verifyPassword(pw, row))) { await addAttempt(db, key); return json({ error: 'Incorrect password.', field: 'password' }, 401); }
  await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id).run();
  await db.prepare('DELETE FROM workspaces WHERE user_id=?').bind(u.id).run();
  await db.prepare('DELETE FROM users WHERE id=?').bind(u.id).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
}
export const onRequest = () => methodNotAllowed();
