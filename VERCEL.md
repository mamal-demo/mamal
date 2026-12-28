# Vercel target

With Odoo as the system of record there is no local database, so the app fits a
serverless host. The same codebase still runs on a plain Node server with SQLite
when no Odoo environment is set.

## What is in the repo for it

- `api/[action].mjs` — one serverless function that answers every `/api/<action>`
  call with the same handlers the Node server uses.
- `vercel.json` — routes `/api/:action` to that function, no build step.
- `SESSION_SECRET` — when set, sessions become signed cookies
  (`<payload>.<hmac>`, 30 days) instead of process memory, so a cold start does
  not log anyone out.

## Environment variables to set in Vercel

| Name | Value |
| --- | --- |
| `ODOO_URL` | `https://mamal.odoo.com` |
| `ODOO_DB` | `mamal` |
| `ODOO_USER` | the account the app signs in as (her admin, or the `api@mamal.eg` service user) |
| `ODOO_API_KEY` | an API key created in Odoo → Preferences → Account Security → New API Key |
| `SESSION_SECRET` | any long random string |

`ODOO_PASSWORD` works instead of `ODOO_API_KEY` for a first run; an API key is
better because it can be revoked without touching the password.

## Deploying

The GitHub account `mamal-demo` already owns `https://github.com/mamal-demo/mamal`.
Sign in to Vercel with that GitHub account (Hobby plan, no card), import the
repo, add the five environment variables above, deploy. No build command and no
output directory are needed.

## What still needs a decision

- **Credential**: the app needs one Odoo credential in the environment. It can be
  her admin account or the `api@mamal.eg` service user; the service user is the
  cleaner choice for a deployment.
- **Cold starts**: the first request after idle pays a few hundred milliseconds
  for the Odoo round trips. Every page load talks to Odoo; nothing is cached.
- **Static files**: the repo root is served as static output, so the `server/`
  sources are reachable by URL the same way they are on GitHub. They contain no
  secrets.
