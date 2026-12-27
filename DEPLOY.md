# نشر معمل — Deployment

## الخلاصة

| Host | Free? | Node server | SQLite file survives restart? |
|------|-------|-------------|-------------------------------|
| **Render** (web service, free) | yes, no card | yes | **no** — ephemeral disk, reseeds on every restart or wake |
| Render + 1 GB disk | $7/mo + disk | yes | yes |
| Fly.io | free allowance varies by account | yes | only with a volume; free volumes are limited |
| Railway | trial credit, then paid | yes | yes with a volume |
| Koyeb | free instance | yes | no free volume |
| Vercel / Netlify | yes | **no** — serverless functions, no writable file system | — |
| Cloudflare Workers + D1 | yes | rewrite needed | yes, but it is a different codebase |

**Recommendation:** ship the judged demo on **Render free**. Everything the judges click works; the
only thing that changes is that after the service sleeps (15 minutes idle) or redeploys, the database
comes back to the seeded demo state. The persistence proof stays honest because it is run locally, and
can be run live inside one session. If the live link must keep its data across restarts, the cheapest
honest option is a Render Starter instance with a 1 GB disk at about $7/month — that is a spending
decision, so it is hers to make.

## What is already in the repo

- `npm start` → `node server.mjs`; the port comes from `PORT`, default 3100.
- The database path comes from `MAMAL_DB`; default `data/mamal.db`. `server/db.mjs` creates the folder.
- `Dockerfile` for any container host (Node 22 alpine, no build, `/data` volume).
- `render.yaml` blueprint: free plan, Frankfurt, `node server.mjs`, `MAMAL_DB` under the project folder.
- No `npm install`: the only dependencies are Node built-ins (`node:sqlite`, `node:crypto`, `node:http`).

## Steps (Render, free)

1. Push the folder to a GitHub repository (public is fine; nothing secret is in it).
2. Render → New → Web Service → connect the repository. Render reads `render.yaml` and fills the rest.
3. Deploy. First boot seeds the database; the link works in ~1 minute.
4. Open the URL, sign in with a demo account, and the whole product is there.

## If the live link must persist

Render → the service → Disks → add a 1 GB disk mounted at `/opt/render/project/src/data`, then set
`MAMAL_DB=/opt/render/project/src/data/mamal.db` (already in `render.yaml`). On the paid plan the disk
survives deploys, and the app behaves exactly like it does locally.

## Known free-tier behaviour, stated plainly

- Cold start: after 15 minutes idle the first request takes 30–60 seconds.
- Restart or redeploy: the SQLite file is gone, so the app reseeds. Any bid, milestone or report made
  on the live link during a session is lost at the next restart.
- Sessions: they live in the same database, so a restart signs everyone out.
