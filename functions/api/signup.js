import { json, sameOrigin, readJson, EMAIL_RE, clientIp, tooMany, addAttempt, hashPassword, createSession, cookie, SESSION_SECS, sweep, now, methodNotAllowed } from '../../_lib/auth.js';

export async function onRequestPost({ request, env, waitUntil }) {
  const db = env.DB;
  if (!db) return json({ error: 'Accounts are temporarily unavailable.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Request blocked.' }, 403);
  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid request.' }, 400);

  const name = String(b.name || '').trim().replace(/\s+/g, ' ');
  const email = String(b.email || '').trim().toLowerCase();
  const pw = String(b.password || '');
  const role = b.role === 'admin' ? 'admin' : b.role === 'parent' ? 'parent' : null;

  if (!role) return json({ error: 'Please choose an account type.', field: 'role' }, 400);
  if (name.length < 2 || name.length > 60) return json({ error: 'Please enter your full name (2 to 60 characters).', field: 'name' }, 400);
  if (email.length > 254 || !EMAIL_RE.test(email)) return json({ error: 'Please enter a valid email address.', field: 'email' }, 400);
  if (pw.length < 8 || pw.length > 128) return json({ error: 'Password must be 8 to 128 characters long.', field: 'password' }, 400);
  if (pw.toLowerCase() === email) return json({ error: 'Password cannot be the same as your email.', field: 'password' }, 400);

  const ipKey = 'su:' + clientIp(request);
  if (await tooMany(db, ipKey, 8, 3600)) return json({ error: 'Too many sign-up attempts. Please try again later.' }, 429);
  await addAttempt(db, ipKey);

  if (await db.prepare('SELECT 1 AS x FROM users WHERE email=?').bind(email).first())
    return json({ error: 'An account with this email already exists. Try signing in.', field: 'email' }, 409);

  const { hash, salt, iters } = await hashPassword(pw);
  const id = crypto.randomUUID();
  try {
    await db.prepare('INSERT INTO users(id,email,name,role,pw_hash,salt,iters,created_at) VALUES(?,?,?,?,?,?,?,?)')
      .bind(id, email, name, role, hash, salt, iters, now()).run();
  } catch (e) {
    return json({ error: 'An account with this email already exists. Try signing in.', field: 'email' }, 409);
  }
  const token = await createSession(db, id);
  if (waitUntil) waitUntil(sweep(db).catch(() => {}));
  return json({ user: { name, email, role } }, 201, { 'set-cookie': cookie(token, SESSION_SECS) });
}
export const onRequest = () => methodNotAllowed();
