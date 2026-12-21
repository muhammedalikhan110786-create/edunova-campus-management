import { json, currentUser, publicUser, methodNotAllowed } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ user: null });
  const u = await currentUser(request, env.DB);
  return json({ user: u ? publicUser(u) : null });
}
export const onRequest = () => methodNotAllowed();
