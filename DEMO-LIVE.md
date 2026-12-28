# Demo runbook — the live URL

**https://mamal-pied.vercel.app/** · Arabic and English · sign-in password for all three demo accounts: `mamal1234`

The app is the interface only. Every record it shows comes from a real Odoo database, read and written on each request.

---

## The five-minute pitch

Open the landing page before you start. The header has two switches you will use: the language toggle (**ع / EN**) and the role switch (**باحث / معمل / إدارة**).

| # | Beat | Who | Where | What to do |
|---|------|-----|-------|-----------|
| 1 | The problem | anyone, not signed in | `#/ar/home` | "A researcher needs a lab test. Today that is phone calls and PDFs." Point at the two paths: post a request, or bid on one. |
| 2 | Client posts a request | **Noura Hassan** `noura.hassan@cu.edu.eg` | `#/ar/new-request` | Three steps: pick tests from the catalogue (XRD, SEM, FTIR…), quantity and deadline, budget and city. Submit. It lands in `#/ar/requests`. |
| 3 | Labs bid | **Nile Analytical Lab** `labs@nile-analytical.com` | `#/ar/feed` | Open the request you just created, place a bid: amount, days, message, and the milestone split. Submit. |
| 4 | Client accepts | back to **Noura** | `#/ar/request/<the request>` | The bid appears with the milestone breakdown. Accept it. A job is created with its milestones, its own page, and a progress bar. |
| 5 | Lab does the work | **Nile Analytical Lab** | `#/ar/jobs` → the job → `#/ar/submit/<job>` | Log hours inside a milestone, then submit the report. |
| 6 | Client approves and pays | **Noura** | the job page | Approve the milestone, then release its payment. The invoice is built from the released milestones with 14% VAT. Show it in `#/ar/reports` and the invoice list. |
| 7 | The platform | **Mamal Admin** `admin@mamal.eg` | `#/ar/admin` | Commission, VAT rate, the 7-day auto-approval window, all requests, all users, support tickets. |

Two rules worth saying out loud during the pitch, because they are the product:

1. **Billing is a milestone price with the work inside it.** Hours are logged inside a milestone; the client approves the milestone; only then can its money be released. The invoice is built from released milestones, never from raw hours.
2. **Silence is approval after seven days.** Pending hours older than the window are approved by the server on the next read. The window is editable in admin settings.

Switch to English at any point with the **EN** button — the layout flips direction, it is not a translation layer on top.

---

## "Where does the data live?"

Say this: **"In Odoo. The site on Vercel is stateless."**

Then, if they want it proved, open **https://mamal2.odoo.com** and show the same record there:

| What the judge saw in the app | Where it is in Odoo |
|---|---|
| a request | a project (`Project` app), one per request |
| a bid, a milestone, a report | tasks on that project |
| a milestone's hours | a timesheet line on the project and its milestone task |
| an invoice with 14% VAT | a posted customer invoice (`Invoicing`) with a 14% sale tax line |
| a support ticket | a Helpdesk ticket |
| a user (client, lab, admin) | a contact (`res.partner`) |
| commission, VAT, auto-approval days | system parameters |

The session is a signed cookie, so nothing is lost when Vercel puts the function to sleep: the next request re-reads Odoo. There is no local database in production at all — the SQLite path exists only for running the project on a laptop.

Honest limits, if asked: this is an Odoo **trial** database, and Odoo has it expiring on **13 January 2027** (`database.expiration_date = 2027-01-13 09:58:16` UTC, about 11:58 Cairo; the banner counts days, the parameter is the real date). After that it has to move to a paid Odoo plan or a self-hosted instance. The demo accounts are also the app's own logins, not Odoo users.

---

## Practical notes

- **Pre-pitch reset, before every run** (about 30 seconds, needs the Odoo variables in the shell): `node tools/reset-demo.mjs`. It deletes the app's own records and seeds the same dataset again, so the site opens clean even though the admin login is public and anyone can change things. It touches nothing outside the app's records.
- **Cold start**: the first click after a quiet period can take a second or two while the function wakes and Odoo answers. Click once, wait, then talk.
- **Nothing resets between sessions.** Whatever a rehearsal creates stays in the database. If the demo data gets messy, the seed can be re-run (`node server/seed-odoo.mjs` fills only what is empty) or the extra records deleted.
- **Do not create a request you do not intend to finish** — a half-finished request stays on the lab feed.
- **Language**: every route takes `ar` or `en` as its first segment (`#/en/dashboard`).
- **Repo**: https://github.com/mamal-demo/mamal — pushing to `main` redeploys the site automatically.
