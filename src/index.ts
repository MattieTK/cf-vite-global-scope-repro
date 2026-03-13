/**
 * Bug reproduction: setInterval at module scope in a lazily-imported module
 * succeeds during `vite dev` but causes a runtime 500 in production.
 *
 * The cache module is dynamically imported on first request, so it passes
 * Cloudflare's upload validation. The error only surfaces at runtime.
 */

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Dynamic import — cache.ts is evaluated lazily on first request
    const cache = await import("./cache");

    const url = new URL(request.url);
    const key = url.searchParams.get("key");

    if (key) {
      const value = cache.get(key);
      return new Response(value ?? "not found");
    }

    return new Response("Hello! The setInterval in cache.ts did not throw.");
  },
};
