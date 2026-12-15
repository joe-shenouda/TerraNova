import { randomBytes } from "node:crypto";
import type { CreateSessionRequest, Session } from "@terra/shared";

export interface SessionStore {
  readonly kind: "memory" | "postgres";
  init(): Promise<void>;
  create(input: CreateSessionRequest): Promise<Session>;
  list(): Promise<Session[]>;
  close(): Promise<void>;
}

function newSessionId(): string {
  return "sess_" + randomBytes(8).toString("hex");
}

export function createMemorySessionStore(): SessionStore {
  const sessions = new Map<string, Session>();
  return {
    kind: "memory",
    async init() { /* nothing to prepare */ },
    async create(input) {
      const s: Session = { id: newSessionId(), title: input.title, mode: input.mode ?? "private", createdAt: new Date().toISOString() };
      sessions.set(s.id, s);
      return s;
    },
    async list() {
      return Array.from(sessions.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async close() { sessions.clear(); }
  };
}

/**
 * Postgres-backed session store. The "pg" module is imported lazily so the API
 * still runs with the in-memory store when DATABASE_URL is not set.
 */
export function createPostgresSessionStore(databaseUrl: string): SessionStore {
  let pool: any = null;
  return {
    kind: "postgres",
    async init() {
      const pg: any = await import("pg");
      const Pool = pg.Pool ?? pg.default?.Pool;
      pool = new Pool({ connectionString: databaseUrl, max: 5, connectionTimeoutMillis: 5000 });
      await pool.query(
        "CREATE TABLE IF NOT EXISTS sessions (" +
        "id text PRIMARY KEY, title text NOT NULL, mode text NOT NULL, " +
        "created_at timestamptz NOT NULL DEFAULT now())"
      );
    },
    async create(input) {
      const createdAt = new Date().toISOString();
      const row = await pool.query(
        "INSERT INTO sessions (id, title, mode, created_at) VALUES ($1, $2, $3, $4) RETURNING id, title, mode, created_at",
        [newSessionId(), input.title, input.mode ?? "private", createdAt]
      );
      const r = row.rows[0];
      return { id: r.id, title: r.title, mode: r.mode, createdAt: new Date(r.created_at).toISOString() };
    },
    async list() {
      const rows = await pool.query("SELECT id, title, mode, created_at FROM sessions ORDER BY created_at DESC LIMIT 200");
      return rows.rows.map((r: any) => ({ id: r.id, title: r.title, mode: r.mode, createdAt: new Date(r.created_at).toISOString() }));
    },
    async close() {
      if (pool) await pool.end();
    }
  };
}

/** Use Postgres when DATABASE_URL is set and reachable; otherwise fall back to memory. */
export async function createSessionStore(databaseUrl: string | undefined, log: (msg: string) => void = () => {}): Promise<SessionStore> {
  if (databaseUrl) {
    try {
      const pgStore = createPostgresSessionStore(databaseUrl);
      await pgStore.init();
      log("sessions: using Postgres");
      return pgStore;
    } catch (err: any) {
      log("sessions: Postgres unavailable (" + (err?.message ?? String(err)) + ") - falling back to in-memory store");
    }
  }
  return createMemorySessionStore();
}
