// SQLite through Node's built-in driver (node:sqlite, Node 22.13+): no native build step, one file
// on disk. Every query lives in this module, so moving to Postgres later means rewriting this file only.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '',
  pw_hash TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id TEXT, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_id TEXT NOT NULL REFERENCES users(id),
  plan TEXT NOT NULL DEFAULT 'lite', billing_customer_id TEXT UNIQUE, billing_subscription_id TEXT,
  sub_status TEXT, period_end INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS members (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','editor','viewer')), created_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);
CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('editor','viewer')), token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, accepted_at INTEGER
);
CREATE TABLE IF NOT EXISTS maps (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '', config TEXT NOT NULL, n_locations INTEGER NOT NULL DEFAULT 0,
  created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS maps_ws ON maps(workspace_id, updated_at);
CREATE TABLE IF NOT EXISTS events (
  map_id TEXT NOT NULL REFERENCES maps(id) ON DELETE CASCADE, day TEXT NOT NULL, type TEXT NOT NULL,
  loc TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (map_id, day, type, loc)
);
CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL, url TEXT NOT NULL, host TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, last_used_at INTEGER
);
CREATE TABLE IF NOT EXISTS connect_codes (
  code_hash TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, url TEXT NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS billing_events (id TEXT PRIMARY KEY, received_at INTEGER NOT NULL);
`;

export const newId = (n = 12) => {
  const abc = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...randomBytes(n)].map((b) => abc[b % abc.length]).join('');
};
const now = () => Date.now();

export function openDb(path = process.env.DATABASE_PATH || 'data/terrafold.db') {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  const q = (sql) => db.prepare(sql);
  const tx = (fn) => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const json = (row) => row && { ...row, config: JSON.parse(row.config) };

  return {
    raw: db, tx,
    // ---- users and sessions
    createUser({ email, name = '', pwHash }) {
      const id = newId();
      q('INSERT INTO users (id, email, name, pw_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(id, email, name, pwHash, now());
      return id;
    },
    userByEmail: (email) => q('SELECT * FROM users WHERE email = ?').get(email),
    userById: (id) => q('SELECT id, email, name, created_at FROM users WHERE id = ?').get(id),
    createSession(tokenHash, userId, workspaceId, ttlMs) { q('INSERT INTO sessions VALUES (?, ?, ?, ?)').run(tokenHash, userId, workspaceId, now() + ttlMs); },
    session: (tokenHash) => q('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?').get(tokenHash, now()),
    setSessionWorkspace: (tokenHash, wsId) => q('UPDATE sessions SET workspace_id = ? WHERE token_hash = ?').run(wsId, tokenHash),
    deleteSession: (tokenHash) => q('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash),
    purgeSessions: () => q('DELETE FROM sessions WHERE expires_at <= ?').run(now()),

    // ---- workspaces and members
    createWorkspace(name, ownerId) {
      const id = newId();
      tx(() => {
        q('INSERT INTO workspaces (id, name, owner_id, created_at) VALUES (?, ?, ?, ?)').run(id, name, ownerId, now());
        q('INSERT INTO members VALUES (?, ?, ?, ?)').run(id, ownerId, 'owner', now());
      });
      return id;
    },
    workspace: (id) => q('SELECT * FROM workspaces WHERE id = ?').get(id),
    workspaceByCustomer: (cus) => q('SELECT * FROM workspaces WHERE billing_customer_id = ?').get(cus),
    setCustomer: (wsId, cus) => q('UPDATE workspaces SET billing_customer_id = ? WHERE id = ?').run(cus, wsId),
    setSubscription(wsId, { plan, subscriptionId, status, periodEnd }) {
      q('UPDATE workspaces SET plan = ?, billing_subscription_id = ?, sub_status = ?, period_end = ? WHERE id = ?').run(plan, subscriptionId, status, periodEnd, wsId);
    },
    workspacesFor: (userId) => q(`SELECT w.id, w.name, w.plan, m.role FROM members m JOIN workspaces w ON w.id = m.workspace_id WHERE m.user_id = ? ORDER BY m.created_at`).all(userId),
    membership: (wsId, userId) => q('SELECT role FROM members WHERE workspace_id = ? AND user_id = ?').get(wsId, userId),
    members: (wsId) => q(`SELECT u.id, u.email, u.name, m.role FROM members m JOIN users u ON u.id = m.user_id WHERE m.workspace_id = ? ORDER BY m.created_at`).all(wsId),
    addMember: (wsId, userId, role) => q('INSERT OR IGNORE INTO members VALUES (?, ?, ?, ?)').run(wsId, userId, role, now()),
    setRole: (wsId, userId, role) => q("UPDATE members SET role = ? WHERE workspace_id = ? AND user_id = ? AND role != 'owner'").run(role, wsId, userId),
    removeMember: (wsId, userId) => q("DELETE FROM members WHERE workspace_id = ? AND user_id = ? AND role != 'owner'").run(wsId, userId),
    seatCount: (wsId) => q('SELECT (SELECT COUNT(*) FROM members WHERE workspace_id = ?) + (SELECT COUNT(*) FROM invites WHERE workspace_id = ? AND accepted_at IS NULL AND expires_at > ?) AS n').get(wsId, wsId, now()).n,

    // ---- invites
    createInvite({ wsId, email, role, tokenHash, invitedBy, ttlMs }) {
      const id = newId();
      q('DELETE FROM invites WHERE workspace_id = ? AND email = ? AND accepted_at IS NULL').run(wsId, email);
      q('INSERT INTO invites VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)').run(id, wsId, email, role, tokenHash, invitedBy, now(), now() + ttlMs);
      return id;
    },
    invites: (wsId) => q('SELECT id, email, role, created_at, expires_at FROM invites WHERE workspace_id = ? AND accepted_at IS NULL AND expires_at > ? ORDER BY created_at').all(wsId, now()),
    inviteByToken: (tokenHash) => q(`SELECT i.*, w.name AS workspace_name FROM invites i JOIN workspaces w ON w.id = i.workspace_id WHERE token_hash = ? AND accepted_at IS NULL AND expires_at > ?`).get(tokenHash, now()),
    acceptInvite: (id) => q('UPDATE invites SET accepted_at = ? WHERE id = ?').run(now(), id),
    deleteInvite: (wsId, id) => q('DELETE FROM invites WHERE workspace_id = ? AND id = ?').run(wsId, id),

    // ---- maps
    createMap(wsId, userId, config) {
      const id = newId(10), t = now();
      q('INSERT INTO maps VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, wsId, config.title || '', JSON.stringify(config), config.locations?.length || 0, userId, t, t);
      return id;
    },
    updateMap(id, config) {
      q('UPDATE maps SET title = ?, config = ?, n_locations = ?, updated_at = ? WHERE id = ?').run(config.title || '', JSON.stringify(config), config.locations?.length || 0, now(), id);
    },
    map: (id) => json(q('SELECT * FROM maps WHERE id = ?').get(id)),
    maps: (wsId) => q('SELECT id, title, n_locations, created_at, updated_at FROM maps WHERE workspace_id = ? ORDER BY updated_at DESC').all(wsId),
    mapCount: (wsId) => q('SELECT COUNT(*) AS n FROM maps WHERE workspace_id = ?').get(wsId).n,
    deleteMap: (id) => q('DELETE FROM maps WHERE id = ?').run(id),

    // ---- analytics (one counter row per map, day, event type and place)
    bump(mapId, day, type, loc = '') {
      q('INSERT INTO events VALUES (?, ?, ?, ?, 1) ON CONFLICT (map_id, day, type, loc) DO UPDATE SET n = n + 1').run(mapId, day, type, loc);
    },
    events: (mapId, fromDay) => q('SELECT day, type, loc, n FROM events WHERE map_id = ? AND day >= ? ORDER BY day').all(mapId, fromDay),
    clearEvents: (mapId) => q('DELETE FROM events WHERE map_id = ?').run(mapId),

    // ---- connected websites (the WordPress plugin): a one-time code, swapped server-to-server for a token
    createConnectCode({ codeHash, wsId, userId, url, ttlMs }) {
      q('DELETE FROM connect_codes WHERE expires_at <= ?').run(now());
      q('INSERT INTO connect_codes VALUES (?, ?, ?, ?, ?)').run(codeHash, wsId, userId, url, now() + ttlMs);
    },
    takeConnectCode(codeHash) {
      return tx(() => {
        const row = q('SELECT * FROM connect_codes WHERE code_hash = ? AND expires_at > ?').get(codeHash, now());
        q('DELETE FROM connect_codes WHERE code_hash = ?').run(codeHash);
        return row;
      });
    },
    createSite({ wsId, userId, url, host, tokenHash }) {
      const id = newId();
      tx(() => {
        // Reconnecting the same site replaces its old token rather than piling up new ones.
        q('DELETE FROM sites WHERE workspace_id = ? AND url = ?').run(wsId, url);
        q('INSERT INTO sites VALUES (?, ?, ?, ?, ?, ?, ?, NULL)').run(id, wsId, userId, url, host, tokenHash, now());
      });
      return id;
    },
    siteByToken(tokenHash) {
      const row = q('SELECT * FROM sites WHERE token_hash = ?').get(tokenHash);
      if (row && (!row.last_used_at || now() - row.last_used_at > 60e3)) q('UPDATE sites SET last_used_at = ? WHERE id = ?').run(now(), row.id);
      return row;
    },
    sites: (wsId) => q('SELECT id, url, host, created_at, last_used_at FROM sites WHERE workspace_id = ? ORDER BY created_at').all(wsId),
    deleteSite: (wsId, id) => q('DELETE FROM sites WHERE workspace_id = ? AND id = ?').run(wsId, id),

    // ---- Billing webhook idempotency (Paddle event ids)
    seenBillingEvent(id) {
      try { q('INSERT INTO billing_events VALUES (?, ?)').run(id, now()); return false; } catch { return true; }
    },
    forgetBillingEvent: (id) => q('DELETE FROM billing_events WHERE id = ?').run(id),
  };
}
