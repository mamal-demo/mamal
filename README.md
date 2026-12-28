# معمل — Mamal

منصة تحاليل عينات: الباحث يطلب تحليل، المعامل تقدم عروض، والعميل يتابع المراحل ويستلم تقرير معتمد.
Sample-analysis marketplace for Egypt: a researcher posts a request, labs bid, milestones are approved and
paid one by one, and the accredited report lands in one place.

**عربي وإنجليزي** (dir flip حقيقي) · **ثلاثة أدوار** · **١٦ شاشة** · **بيانات محفوظة في SQLite**.

---

## Run it

```bash
node server.mjs
# → http://localhost:3100
```

Node 22 or newer. No `npm install`, no database server, no keys, no external services.
The first run creates `data/mamal.db` and seeds it with demo data.
Delete that file to get the demo state back.

`PORT=8080 node server.mjs` to change the port.

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| باحث / عميل — Noura Hassan (Cairo University) | `noura.hassan@cu.edu.eg` | `mamal1234` |
| معمل — Nile Analytical Lab | `labs@nile-analytical.com` | `mamal1234` |
| إدارة — Mamal Admin | `admin@mamal.eg` | `mamal1234` |

The header role switch (باحث / معمل / إدارة) shows each side of the product without signing in.
Signing in from the landing page sets a real session cookie and wins over the switch.

## How the data survives a restart

Everything is written to SQLite as it happens: users, sessions, requests, bids, jobs, milestones,
hours, reports, invoices, tickets and platform settings. Stop the server (Ctrl-C) and start it again —
the same rows come back, including the session cookie, so you stay signed in.

```
data/mamal.db          the database (WAL mode)
server/db.mjs          schema, one file
server/seed.mjs        demo seed, runs only when the database is empty
server/api.mjs         every action, with the Odoo model it maps to above each handler
server.mjs             static files + JSON API, one command
```

## The 16 screens

| # | Screen | Route | Role |
|---|--------|-------|------|
| 1 | Landing + sign in / up | `#/ar/home` | public |
| 2 | Client dashboard | `#/ar/dashboard` | client |
| 3 | New request (3 steps) | `#/ar/new-request` | client |
| 4 | My requests | `#/ar/requests` | client |
| 5 | Request detail + bids received | `#/ar/request/req-1` | client |
| 6 | Job detail: milestones, hours, report, invoice | `#/ar/job/job-6` | client + lab |
| 7 | Delivered reports | `#/ar/reports` | client |
| 8 | Support tickets | `#/ar/support` | all |
| 9 | Profile and settings | `#/ar/profile` | all |
| 10 | Lab dashboard | `#/ar/lab` | lab |
| 11 | Open requests feed | `#/ar/feed` | lab |
| 12 | My bids | `#/ar/bids` | lab |
| 13 | My jobs | `#/ar/jobs` | lab |
| 14 | Deliver report | `#/ar/submit/job-1` | lab |
| 15 | Earnings | `#/ar/earnings` | lab |
| 16 | Admin overview | `#/ar/admin` | admin |

## The two rules the product is built on

1. **Billing is a milestone price with the work inside it.** Hours are logged inside a milestone, the
   client approves the milestone, and only then can its payment be released. The invoice is built from
   released milestones, never from raw hours.
2. **The client approves; 7 days without objection approves automatically.** Pending hours older than
   seven days are approved by the server on the next read (and by a one-minute sweep while it runs).
   The window is editable in the admin settings.

## Seeded with

8 tests (XRD, SEM, FTIR, HPLC, CV, TGA, ICP-OES, particle size) with EGP prices, 5 labs with
specialties (Nile Analytical, Cairo Materials, Alexandria Analytical, Delta Polymer, Energy & Battery),
6 researchers and industry clients (Cairo University, Ain Shams, AUC, Eva Pharma, Elsewedy Cables,
Nile University), 6 requests, 12 bids, 6 jobs with 15 milestones, 23 logged hours, 3 reports, 6 invoices,
5 support tickets.

## Where Odoo sits

`server/api.mjs` is the only place that talks to the database. Each handler has the Odoo model it will
become written above it (`res.users`, `crm.lead`, `sale.order`, `project.project`, `project.task`,
`account.analytic.line`, `account.move`, `helpdesk.ticket`). The browser only ever calls `/api/<name>`,
so moving a handler to Odoo's JSON-RPC leaves every screen untouched.


## Running on Odoo

See [ODOO.md](ODOO.md). Set `ODOO_URL`, `ODOO_DB`, `ODOO_USER` and
`ODOO_API_KEY` and every record the app reads or writes is an Odoo record;
leave them unset and the SQLite file is used.
