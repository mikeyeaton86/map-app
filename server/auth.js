// Passwords (scrypt), session cookies and the request guards every API route uses.
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

export const SESSION_COOKIE = 'tf_session';
const SESSION_TTL = 30 * 864e5;

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
export function checkPassword(pw, stored) {
  const [kind, s, k] = String(stored).split('$');
  if (kind !== 'scrypt') return false;
  const want = Buffer.from(k, 'base64'), got = scryptSync(pw, Buffer.from(s, 'base64'), want.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(want, got);
}
export const token = () => randomBytes(32).toString('base64url');
export const sha = (t) => createHash('sha256').update(t).digest('hex');

export function startSession(c, db, userId, workspaceId) {
  const t = token();
  db.createSession(sha(t), userId, workspaceId, SESSION_TTL);
  setCookie(c, SESSION_COOKIE, t, { httpOnly: true, sameSite: 'Lax', secure: c.get('secure'), path: '/', maxAge: SESSION_TTL / 1000 });
}
export function endSession(c, db) {
  const t = getCookie(c, SESSION_COOKIE);
  if (t) db.deleteSession(sha(t));
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

/** Loads the signed-in user and their current workspace (if any) onto the request. */
export const loadSession = (db) => async (c, next) => {
  const t = getCookie(c, SESSION_COOKIE);
  const s = t && db.session(sha(t));
  if (s) {
    const user = db.userById(s.user_id);
    let wsId = s.workspace_id, role = wsId && db.membership(wsId, s.user_id)?.role;
    if (!role) { // removed from that workspace: fall back to the first one they still belong to
      const first = db.workspacesFor(s.user_id)[0];
      wsId = first?.id; role = first?.role;
      if (wsId) db.setSessionWorkspace(sha(t), wsId);
    }
    c.set('user', user); c.set('tokenHash', sha(t));
    if (wsId) { c.set('ws', db.workspace(wsId)); c.set('role', role); }
  }
  await next();
};

const fail = (c, status, error) => c.json({ error }, status);
export const requireUser = async (c, next) => (c.get('user') ? next() : fail(c, 401, 'Sign in first.'));
export const requireWorkspace = async (c, next) => (c.get('ws') ? next() : fail(c, 401, 'Sign in first.'));
/** owner > editor > viewer */
export const requireRole = (min) => async (c, next) => {
  const rank = { viewer: 0, editor: 1, owner: 2 };
  if (!c.get('ws')) return fail(c, 401, 'Sign in first.');
  if (rank[c.get('role')] < rank[min]) return fail(c, 403, min === 'owner' ? 'Only the workspace owner can do that.' : 'You have view-only access to this workspace.');
  return next();
};

/**
 * CSRF: cookies are SameSite=Lax, and every state-changing API call must also come from our own origin
 * (Origin header: the request's own origin, APP_URL, or EXTRA_ORIGINS) with a JSON body, which a cross-site form can't send.
 */
export const sameOrigin = (allowed) => async (c, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) return next();
  const origin = c.req.header('origin');
  if (origin && origin !== new URL(c.req.url).origin && !allowed.includes(origin)) return fail(c, 403, 'Cross-site request blocked.');
  const ct = c.req.header('content-type') || '';
  if (c.req.method !== 'DELETE' && !ct.startsWith('application/json')) return fail(c, 415, 'Send JSON.');
  return next();
};

export const validEmail = (e) => typeof e === 'string' && e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
export const normEmail = (e) => String(e || '').trim().toLowerCase();
