/**
 * This module has a setInterval at module scope — a common Node.js pattern
 * for cache cleanup. It will be lazily imported by the worker entry on
 * first request, so it passes Cloudflare's upload validation but fails
 * at runtime with a 500.
 */

const cache = new Map<string, { value: string; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

// This runs at module evaluation time — disallowed in Workers global scope.
const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (now - entry.timestamp > CACHE_TTL) {
      cache.delete(key);
    }
  }
}, 60_000);

export function get(key: string): string | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

export function set(key: string, value: string): void {
  cache.set(key, { value, timestamp: Date.now() });
}
