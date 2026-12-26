import { json, sameOrigin, readJson, currentUser, verifyPassword, hashPassword, tooMany, addAttempt, createSession, cookie, SESSION_SECS, methodNotAllowed } from '../../_lib/auth.js';

// Change the password of the signed-in account; all other sessions are signed out.
export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return json({ error: 'Accounts are temporarily unavailable.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Request blocked.' }, 403);
  const u = await currentUser(request, db);
  if (!u) return json({ error: 'Please sign in again.' }, 401);
  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid request.' }, 400);
  const cur = String(b.current || ''), next = String(b.next || '');
  if (!cur || cur.length > 128) return json({ error: 'Enter your current password.', field: 'current' }, 400);
  if (next.length < 8 || next.length > 128) return json({ error: 'New password must be 8 to 128 characters long.', field: 'next' }, 400);
  if (next === cur) return json({ error: 'New password must be different from the current one.', field: 'next' }, 400);
  if (next.toLowerCase() === u.email) return json({ error: 'Password cannot be the same as your email.', field: 'next' }, 400);
  const key = 'pw:' + u.id;
  if (await tooMany(db, key, 5, 900)) return json({ error: 'Too many attempts. Please wait 15 minutes.' }, 429);
  const row = await db.prepare('SELECT pw_hash,salt,iters FROM users WHERE id=?').bind(u.id).first();
  if (!row || !(await verifyPassword(cur, row))) { await addAttempt(db, key); return json({ error: 'Current password is incorrect.', field: 'current' }, 401); }
  const { hash, salt, iters } = await hashPassword(next);
  await db.prepare('UPDATE users SET pw_hash=?, salt=?, iters=? WHERE id=?').bind(hash, salt, iters, u.id).run();
  await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id).run();
  const token = await createSession(db, u.id);
  return json({ ok: true }, 200, { 'set-cookie': cookie(token, SESSION_SECS) });
}
export const onRequest = () => methodNotAllowed();
