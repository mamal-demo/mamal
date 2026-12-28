# معمل on Odoo

The app has one seam: every screen calls an action in `server/api.mjs`, and every
action reads and writes through a store. With Odoo configured, that store is
Odoo (`server/store-odoo.mjs`) and SQLite is never opened. Without it, the
zero-config SQLite file runs exactly as before.

## Point the app at a database

```bash
ODOO_URL=https://mamal.odoo.com \
ODOO_DB=mamal \
ODOO_USER=kholoudahmedll88@gmail.com \
ODOO_API_KEY=<key from Odoo → Preferences → Account Security → New API Key> \
node server.mjs
```

`ODOO_PASSWORD` works instead of `ODOO_API_KEY` for a first sign-in; an API key
is the right long-term credential because it can be revoked on its own and does
not expose the account password.

On the first start against an empty database the app seeds the same demo
dataset the SQLite version uses: 12 partners, 8 test products, 6 requests,
12 bids, 6 jobs, 15 milestones, 23 timesheet lines, 3 reports, 6 invoices,
5 tickets and the platform settings.

## What maps where

| Mamal | Odoo model | Notes |
| --- | --- | --- |
| user (client / lab / admin) | `res.partner` | `ref` = `MAMAL:USR:<id>`, labs are companies |
| test catalogue | `product.product` | `default_code` = XRD, SEM…, `list_price` in EGP, type service |
| request | `project.project` | one project per request, `partner_id` = client |
| bid | `project.task` | task on the request project, `allocated_hours` = days × 8 |
| job (awarded request) | `project.project` | its own project, milestones and timesheets hang off it |
| milestone | `project.milestone` + `project.task` | milestone holds name/deadline/reached; its task holds planned hours, scope and the amount |
| work log | `account.analytic.line` | real timesheet line: `unit_amount` = hours, on the job project and the milestone task |
| report | `project.task` | on the job project, version in the name |
| invoice | `account.move` (`out_invoice`) | one line per released milestone, 14% VAT as a sale tax, posted. The app's block sits in `invoice_origin`, never in `ref`: Odoo builds a move's display name as `name (ref)`, so a tag in `ref` shows the raw JSON next to the invoice number everywhere the record appears |
| support ticket | `helpdesk.ticket` | requester as partner, priority mapped |
| platform settings | `ir.config_parameter` | keys `mamal.commission`, `mamal.vat`, `mamal.autoApproveDays`… |

## What does not map cleanly (and what the app does about it)

Odoo has no field for these, so they travel in a small JSON block written as
`[MAMAL:XX]…[/MAMAL:XX]`. The block lives in `x_mamal_block`, a custom text field
added to `project.project`, `project.task`, `helpdesk.ticket` and
`product.product` that no view displays — a block in `description` showed the raw
JSON to anyone who opened the record, and one in `account.move.ref` was printed
inside the invoice name, because Odoo builds that name as `name (ref)`. Invoices
keep theirs in `invoice_origin`. `tools/clean-blocks.mjs` migrates old records
(`copy`, then `clear` once the app reads the new field). Partner blocks stay in
`comment`.

- **Arabic titles.** Odoo's `name` fields are single-language here; the English
  title goes in `name`, the Arabic one in the block.
- **Milestone money.** `project.milestone` has no amount. The amount sits in the
  milestone task's block and is also visible in the milestone name
  (`Run samples · 4400 EGP`). Odoo's own billing path for milestones is a sale
  order line (`sale_line_id`); the app does not create sale orders, so the
  invoice is built from the released milestones instead.
- **Milestone status** (pending / in review / approved / paid). Odoo only has
  `is_reached`. `is_reached` is set for approved and paid, the finer state is in
  the block.
- **Work-log approval.** A timesheet line has no approval field, so the state
  rides in the line name (`… · approved`). Hours, dates, project and task are
  real Odoo fields.
- **Invoice status** (due / paid). Odoo computes `payment_state` from payments;
  the app does not register payments, so the invoice is posted in Odoo and the
  app's own due/paid flag lives in the invoice block.
- **Support ticket messages** are kept in the ticket block rather than as
  `mail.message` records, to avoid HTML round-tripping.
- **Passwords** are scrypt hashes stored in the partner block; the app keeps its
  own session cookie and does not use Odoo logins for the demo accounts.

## Sessions and serverless

Sessions are in process memory, and users, tickets and every business record
come from Odoo, so a serverless deployment (Vercel functions) has no local state
to lose. The next step for that target is moving sessions to a signed cookie so
a cold start does not log anyone out.
