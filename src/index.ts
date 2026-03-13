/**
 * Bug reproduction: setInterval at module scope succeeds during `vite dev`
 * but throws in production / `wrangler dev`.
 *
 * Expected: both environments should throw:
 *   "Disallowed operation called within global scope"
 *
 * Actual: `vite dev` silently permits it because module code is evaluated
 * inside a Durable Object fetch handler via __VITE_UNSAFE_EVAL__, which
 * provides an active I/O context at module evaluation time.
 */

// This should fail in ALL environments — it's a global-scope timer.
const cleanup = setInterval(() => {
  console.log("cache cleanup tick");
}, 60_000);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return new Response("Hello! The setInterval at global scope did not throw.");
  },
};
