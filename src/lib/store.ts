import type { SessionState } from "./types";

// Session storage. shortcut: in-memory Map is single-instance only;
// set UPSTASH_REDIS_REST_URL/TOKEN on Vercel for shared storage.
const mem = new Map<string, SessionState>();
const TTL = 2 * 60 * 60;

function redisCreds(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(cmd: string[]): Promise<unknown> {
  const c = redisCreds();
  if (!c) throw new Error("no redis");
  const res = await fetch(`${c.url}/${cmd.map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${c.token}` },
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  return (await res.json()) as { result?: unknown };
}

export async function saveSession(s: SessionState): Promise<void> {
  mem.set(s.id, s);
  try { await redis(["SETEX", `session:${s.id}`, String(TTL), JSON.stringify(s)]); } catch { /* fall back to memory */ }
}

export async function loadSession(id: string): Promise<SessionState | null> {
  // Memory first (same-instance fast path); validate expiry either way.
  const hit = mem.get(id);
  if (hit && hit.expiresAt > Date.now()) return hit;
  if (hit) mem.delete(id);
  try {
    const { result } = (await redis(["GET", `session:${id}`])) as { result?: string };
    if (result) {
      const s = JSON.parse(result) as SessionState; // server-side stored data only
      if (s.expiresAt > Date.now()) { mem.set(id, s); return s; }
    }
  } catch { /* no redis configured */ }
  return null;
}
