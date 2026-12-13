// Best-effort, in-memory limit per IP. On serverless each instance has its own memory,
// so this only slows down abuse; use a shared store (e.g. Upstash Redis) for a hard limit.
const hits = new Map<string, number[]>();

export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
