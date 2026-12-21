import { json, sameOrigin, readJson, clientIp, tooMany, addAttempt, clearAttempts, verifyPassword, burnTime, createSession, cookie, SESSION_SECS, publicUser, methodNotAllowed } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return json({ error: 'Accounts are temporarily unavailable.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Request blocked.' }, 403);
  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid request.' }, 400);

  const email = String(b.email || '').trim().toLowerCase();
  const pw = String(b.password || '');
  if (!email || !pw || email.length > 254 || pw.length > 128) return json({ error: 'Enter your email and password.' }, 400);

  const ip = clientIp(request);
  const accKey = 'li:' + email + ':' + ip, ipKey = 'lip:' + ip;
  if ((await tooMany(db, accKey, 6, 900)) || (await tooMany(db, ipKey, 30, 900)))
    return json({ error: 'Too many failed attempts. Please wait 15 minutes and try again.' }, 429);

  const row = await db.prepare('SELECT id,name,email,role,pw_hash,salt,iters FROM users WHERE email=?').bind(email).first();
  let ok = false;
  if (row) ok = await verifyPassword(pw, row); else await burnTime(pw);
  if (!ok) {
    await addAttempt(db, accKey); await addAttempt(db, ipKey);
    return json({ error: 'Incorrect email or password.' }, 401);
  }
  await clearAttempts(db, accKey);
  const token = await createSession(db, row.id);
  return json({ user: publicUser(row) }, 200, { 'set-cookie': cookie(token, SESSION_SECS) });
}
export const onRequest = () => methodNotAllowed();
