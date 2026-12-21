// Shared helpers for EduNova accounts (Cloudflare Pages Functions + D1)
const enc = new TextEncoder();
export const ITERS = 100000;          // maximum PBKDF2 iterations supported by Workers
export const COOKIE = 'edu_session';
export const SESSION_SECS = 7 * 24 * 3600;
export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const DUMMY_SALT = new Uint8Array(16);

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  });
const toB64 = (u) => btoa(String.fromCharCode(...u));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toHex = (u) => [...u].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
export async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}
export function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i];
  return r === 0;
}
export async function sha256Hex(s) {
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));
}
export const sameOrigin = (req) => { const o = req.headers.get('origin'); return !o || o === new URL(req.url).origin; };
export const clientIp = (req) => req.headers.get('cf-connecting-ip') || 'unknown';
export function readCookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
export const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
export async function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = await pbkdf2(pw, salt, ITERS);
  return { hash: toB64(h), salt: toB64(salt), iters: ITERS };
}
export async function verifyPassword(pw, row) {
  const h = await pbkdf2(pw, fromB64(row.salt), row.iters);
  return safeEqual(h, fromB64(row.pw_hash));
}
export const burnTime = (pw) => pbkdf2(pw, DUMMY_SALT, ITERS); // equalise timing when the account does not exist
export const now = () => Math.floor(Date.now() / 1000);
export async function createSession(db, userId) {
  const token = toHex(randomBytes(32));
  const t = now();
  await db.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)')
    .bind(await sha256Hex(token), userId, t, t + SESSION_SECS).run();
  return token;
}
export async function currentUser(req, db) {
  const t = readCookie(req, COOKIE);
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  return await db.prepare('SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?')
    .bind(await sha256Hex(t), now()).first();
}
export async function tooMany(db, key, limit, windowSecs) {
  const r = await db.prepare('SELECT COUNT(*) AS n FROM attempts WHERE key=? AND ts>?').bind(key, now() - windowSecs).first();
  return ((r && r.n) || 0) >= limit;
}
export const addAttempt = (db, key) => db.prepare('INSERT INTO attempts(key,ts) VALUES(?,?)').bind(key, now()).run();
export const clearAttempts = (db, key) => db.prepare('DELETE FROM attempts WHERE key=?').bind(key).run();
export async function sweep(db) {
  await db.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now()).run();
  await db.prepare('DELETE FROM attempts WHERE ts<?').bind(now() - 86400).run();
}
export const publicUser = (u) => ({ name: u.name, email: u.email, role: u.role });
export async function readJson(req) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) return null;
  try { const b = await req.json(); return b && typeof b === 'object' ? b : null; } catch { return null; }
}
export const methodNotAllowed = () => json({ error: 'Method not allowed' }, 405);
