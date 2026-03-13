# Reproduction: `@cloudflare/vite-plugin` does not enforce global scope restrictions during `vite dev`

Cloudflare Workers forbid async I/O operations (`fetch`, `setTimeout`, `setInterval`, `crypto.getRandomValues`) at module scope (top-level). This restriction is correctly enforced by `wrangler dev` and in production, but **silently permitted** during `vite dev` with `@cloudflare/vite-plugin`.

## Steps to reproduce

```bash
npm install
```

### 1. `vite dev` (bug - no error)

```bash
npx vite dev
# In another terminal:
curl http://localhost:5173/
# => "Hello! The setInterval at global scope did not throw."
```

### 2. `wrangler dev` (correct - throws error)

```bash
npx vite build && npx wrangler dev
# => ERROR: Disallowed operation called within global scope...
```

### 3. `wrangler deploy` (correct - rejects upload)

```bash
npx vite build && npx wrangler deploy
# => A request to the Cloudflare API failed.
#    Disallowed operation called within global scope... [code: 10021]
```

## Expected behaviour

Both `vite dev` and `wrangler dev` / production should throw:

```
Disallowed operation called within global scope. Asynchronous I/O
(ex: fetch() or connect()), setting a timeout, and generating random
values are not allowed within global scope.
```

## Actual behaviour

`vite dev` silently permits the `setInterval` at module scope and serves requests normally. The error only surfaces when deploying or running `wrangler dev` against the built output.

## Why this happens

The Vite plugin uses a two-layer architecture during `vite dev`:

1. A wrapper worker runs in workerd with a `__VITE_RUNNER_OBJECT__` Durable Object
2. Application modules are loaded on-demand via Vite's `ModuleRunner`, evaluated using `__VITE_UNSAFE_EVAL__` inside the DO's `fetch` handler

Because module evaluation happens inside an active I/O context (the DO fetch handler), workerd sees the `setInterval` as executing within a request handler rather than at global scope, and permits it.

In contrast, `wrangler dev` and production load the bundled Worker as a native ES module, where module-level code runs during initialisation with no active `IoContext`, correctly triggering the error.

## Impact

This creates a silent dev/production parity gap. Code that works during development fails on deploy with no prior warning. The pattern of using `setInterval` for cache cleanup at module scope is common in Node.js servers and easy to write without realising it will fail in Workers.

## Environment

- `@cloudflare/vite-plugin`: 1.28.0
- `wrangler`: 4.73.0
- `vite`: 7.3.1
