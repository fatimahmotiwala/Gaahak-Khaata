# Server to-do list (from the client side)

Written by Prabha's side so nothing gets missed. It lists what the app does **without** the server's help, or only in the browser, so the server should take over or double-check it (rule 6: never trust the browser).

Checked against `origin/main` (Fatimah's server, "Add backend: auth, customers, ledger").

## 1. Already backed by the server (nothing to do)

| What the app does | Server route |
|---|---|
| Sign up, log in, choose shop, add another shop | `/api/auth/*`, `POST /api/shops` |
| Customer list, search, "only who owe" | `GET /api/customers?search=&owing=true` |
| Archived customers (tick "Show archived") | `GET /api/customers?archived=true` |
| Add customer | `POST /api/customers` |
| Edit customer, archive / unarchive | `PATCH /api/customers/:id` |
| Customer page (totals, history, running balance) | `GET /api/customers/:id` |
| Add credit / payment | `POST /api/customers/:id/entries` |
| Void an entry (reason required) | `POST /api/entries/:id/void` |

## 2. Rules the client checks, but the server does not (please add)

The client stops bad input first, but anyone can call the API directly. These should be rejected by the server too, with a clear `message`.

| Where | Rule the client uses | What the server does today |
|---|---|---|
| `POST /auth/register`, `POST /shops` | Shop name: 1 to 50 characters | Any length |
| `POST /auth/register` | Password: 8 to 64 characters, at least one letter and one number | Only 8 or more |
| `POST /auth/register`, `POST /auth/login`, Owner model | Phone: 11 digits, starts with `03` (one dash allowed, removed by `cleanPhone`) | Any 11 digits |
| `POST /customers`, `PATCH /customers/:id` | Customer phone, if given: 11 digits starting with `03`; save it without dashes or spaces | Any text is saved as typed |
| `POST /customers`, `PATCH` | Name and notes: reasonable maximum (suggest name 50, notes 200). The client has no limit yet, so agree on numbers and tell Prabha | No limit |
| `POST /customers/:id/entries` | Reason / note: at most 100 characters | No limit |
| `POST /entries/:id/void` | Void reason: at most 100 characters | No limit |
| `POST /customers/:id/entries` | Date must not be in the future (the date box stops at today) | Any real date |
| `POST /customers/:id/entries` | Amount has an upper limit (the box allows 12 characters). Suggest a maximum such as Rs 10,000,000 | No upper limit |

If a limit changes, tell Prabha: the same numbers are in `client/src/utils/validation.js` and in the error texts in `client/src/i18n.js`.

## 3. Things the client does only in the browser (need a server route)

### 3a. Each shop's own quick-pick reasons  (most important)
- **Now:** when a credit is saved, its reason is remembered in the browser (localStorage, per shop, per device). It shows as tap buttons under the reason box. A different phone starts with no list.
- **Wanted:** `GET /api/entries/reasons` (logged in, shop chosen) returns the shop's most used credit reasons, most used first, for example `{ "reasons": ["Sabzi", "Chai", "Ration"] }`.
  - Only this shop's entries, only `type: 'credit'`, ignore voided entries, treat "Sabzi" and "sabzi" as the same, return at most 10.
  - Suggest a MongoDB aggregation: match shop and credit, group by lower-cased note, count, sort by count.
- Then Prabha switches the client from localStorage to this route (`client/src/utils/reasons.js`).

### 3b. Starting balance when adding a customer
- **Now:** the Add customer form has "Amount they owe now" (or a tick "They owe nothing right now"). The client makes **two** requests: `POST /customers`, then `POST /customers/:id/entries` with `type: 'credit'`, today's date and the note **"Previous balance"** (the note is translated, so it is "Previous balance", "پچھلا بقایا" or "Pichla baqaya").
- **Problems:**
  1. It is a normal credit, so it will be counted in the credit-frequency report and in "unpaid credits" on the statement page. A starting balance is not a purchase.
  2. The note changes with the language, so the server cannot tell it is a starting balance.
  3. Two requests: if the second one fails the customer exists without the balance. (The client lets the user tap Save again to retry only the amount, so nothing is duplicated, but one request would be safer.)
- **Wanted (pick one):**
  - Add an optional `openingBalance` (rupees, same rules as an amount) to `POST /customers`. The server creates the customer and the first entry together and marks the entry `opening: true`. Return the customer.
  - Add `opening: Boolean` (default `false`) to the Entry model and leave `opening` entries out of the credit-frequency report. Show them in the history and in the balance.
- Then Prabha sends one request and shows the entry as "Previous balance" from the `opening` flag.

### 3c. Customer name in Urdu (only if the team decides yes)
- **Now:** a name is shown exactly as typed. A shopkeeper can type it in Urdu, but searching "hafsa" will not find "حفصہ".
- **Option:** optional `nameUr` on Customer (create, edit, return, and included in `?search=`). The client then shows it when the app is in Urdu. Decide this before the Dashboard is built, because the Dashboard also lists names.

### 3d. Language choice
- Saved only in the browser. This is fine; no server change needed unless you want it to follow the owner across phones (optional `language` on Owner).

## 4. Small server fixes noticed while testing

- **Missing body crashes:** `req.body.name` (and similar) throws a 500 if a request arrives with no JSON body. Use `const body = req.body ?? {}` at the top of each route. Express 5 leaves `req.body` undefined in that case.
- **`docs/CUSTOMERS_API.md` is out of date:** it says money is whole rupees. The server now stores whole paisa and sends rupees.paisa (`450.25`). Entries, void and the full customer response are not in that file yet. Please update it so both sides read the same thing.

## 5. Not built yet (from the build guide)

These screens still need server routes, so they are the next things to agree on:
- **Dashboard:** total owed, top debtors, credit-frequency report.
- **Share box and public Statement page** (guide Chapter 12): create / renew / turn off a share link (random token), and a public route (no login) that returns the statement for a token. `shareToken` is already on the Customer model but has no routes.
- Deployment settings (Chapter 16).

## 6. Quick checklist for Fatimah

- [ ] Shop name max 50 (register and `POST /shops`)
- [ ] Password 8 to 64, with a letter and a number
- [ ] Phone starts with `03` (owner and customer), customer phone saved without dashes
- [ ] Limits for customer name, notes, entry reason, void reason
- [ ] No future dates, an upper limit on amounts
- [ ] `GET /api/entries/reasons`
- [ ] Starting balance in `POST /customers` (+ `opening` flag, kept out of the frequency report)
- [ ] Decide on `nameUr`
- [ ] `req.body ?? {}` in every route
- [ ] Update `docs/CUSTOMERS_API.md`
- [ ] Dashboard routes, share-link routes, public statement route
