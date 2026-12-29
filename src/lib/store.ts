import type { Session } from "./contracts";

// Session storage, lead-owned. shortcut: in-memory Map is single-instance
// only; set UPSTASH_REDIS_REST_URL/TOKEN on Vercel for shared storage.
const mem = new Map<string, Session>();
const TTL_SECONDS = 2 * 60 * 60;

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

export async function saveSession(s: Session): Promise<void> {
  // Opportunistic cleanup of expired in-memory sessions.
  const now = Date.now();
  for (const [id, existing] of mem) if (existing.expiresAt <= now) mem.delete(id);
  mem.set(s.id, s);
  try { await redis(["SETEX", `session:${s.id}`, String(TTL_SECONDS), JSON.stringify(s)]); } catch { /* fall back to memory */ }
}

export async function loadSession(id: string): Promise<Session | null> {
  const hit = mem.get(id);
  if (hit && hit.expiresAt > Date.now()) return hit;
  if (hit) mem.delete(id);
  try {
    const { result } = (await redis(["GET", `session:${id}`])) as { result?: string };
    if (result) {
      const s = JSON.parse(result) as Session; // only server-written data is stored
      if (s.expiresAt > Date.now()) { mem.set(id, s); return s; }
    }
  } catch { /* redis not configured */ }
  return null;
}
