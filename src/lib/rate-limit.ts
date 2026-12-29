// Rate limiting: Upstash Redis (REST INCR) when configured, else in-memory.
// shortcut: in-memory window is per-instance; Redis path shares the count.
const hits = new Map<string, number[]>();

export function rateLimited(key: string, max = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > max;
}

function redisCreds(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export async function rateLimitedAsync(key: string, max = 30, windowSeconds = 60): Promise<boolean> {
  const c = redisCreds();
  if (!c) return rateLimited(key, max, windowSeconds * 1000);
  try {
    const headers = { Authorization: `Bearer ${c.token}` };
    const incr = await fetch(`${c.url}/incr/${encodeURIComponent(`rl:${key}`)}`, { headers });
    if (!incr.ok) throw new Error(`redis ${incr.status}`);
    const { result } = (await incr.json()) as { result?: number };
    const count = result ?? 0;
    if (count === 1) {
      await fetch(`${c.url}/expire/${encodeURIComponent(`rl:${key}`)}/${windowSeconds}`, { headers }).catch(() => undefined);
    }
    return count > max;
  } catch {
    return rateLimited(key, max, windowSeconds * 1000); // Redis down ≠ open floodgates
  }
}
