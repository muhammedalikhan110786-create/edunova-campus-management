import { json, sameOrigin, readCookie, sha256Hex, COOKIE, cookie, methodNotAllowed } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Request blocked.' }, 403);
  const t = readCookie(request, COOKIE);
  if (env.DB && t && /^[a-f0-9]{64}$/.test(t))
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256Hex(t)).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
}
export const onRequest = () => methodNotAllowed();
