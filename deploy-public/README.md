# Public deploy
Vercel root directory deploy-public/, build --variant=public. Indexable, no auth.
Builds legacy `/` and Perspective+ `/perspective/`.

This copy is the rewrite-free reference config. The live public root is
built from the private repo's `deploy-public/`, which adds the gated
full-path rewrites (the gated origin must never enter this repo).
Never sync the two copies; deploying this one as-is would drop the
gated paths.
