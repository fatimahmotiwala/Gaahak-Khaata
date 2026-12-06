# Customers and entries API (what the server does today)

Checked against `server/routes/customers.js`, `server/routes/entries.js` and the Customer / Entry models, and against what the client screens expect. Same style as AUTH_API.md.

If a name or shape changes, tell Prabha and the client will change. Things the client expects that the server does **not** do yet are in `SERVER_TODO.md`.

## Rules for every route here

- Needs the login token (`Authorization: Bearer <token>`) **with a shop selected** (the token from `select-shop`).
- The shop always comes from the token, never from the body or the URL (rule 1).
- Errors are `{ "message": "..." }`: 400 bad input, 401 not logged in, 404 not found.
- A bad id, or an id from another shop, gives `404`, never `403`.
- **Money:** stored as whole paisa (Rs 450.25 is `45025`), sent and received as **rupees with up to 2 decimals** (`450.25`). The client never sees paisa.
- **Dates:** a plain `"YYYY-MM-DD"` string, a calendar day (not a time).
- **Nothing is ever deleted.** A wrong entry is voided; a customer is archived.

## The shapes

### Customer (in lists and after add / edit)

```json
{
  "id": "665f...",
  "name": "Ali Raza",
  "phone": "03001234567",
  "notes": "",
  "archived": false,
  "totalCredit": 1500,
  "totalPaid": 500.5,
  "balance": 999.5
}
```

- `balance = totalCredit - totalPaid`, **voided entries are ignored**. It is worked out each time, never stored.
- A negative balance means the customer paid in advance.
- A customer with no entries has all three at `0`.
- The share token is never sent.

### Entry

```json
{
  "id": "...",
  "type": "credit",
  "amount": 450.25,
  "date": "2025-11-03",
  "note": "Rice",
  "voided": false,
  "voidReason": "",
  "runningBalance": 1500,
  "paidAmount": 200,
  "remaining": 250.25,
  "status": "partial"
}
```

- `type` is `"credit"` (customer took goods, owes more) or `"payment"` (customer paid, owes less).
- `runningBalance`: the customer's balance right after this entry (voided entries do not move it).
- `paidAmount`, `remaining`, `status` are only on credits: payments are matched to the oldest credits first (FIFO). The statement page uses `remaining`.
- The add route (`POST .../entries`) and the void route return the same shape, but without `runningBalance` (only the full history has it).

## Routes

### List customers

`GET /api/customers?search=ali&owing=true&archived=true`

- `search` (optional): case-insensitive "contains" on name or phone. Special characters are escaped.
- `owing=true` (optional): only customers with balance greater than 0.
- `archived=true` (optional): only archived customers. Without it, only active ones.
- Sorted by name, A to Z.
- Reply: `{ "customers": [ Customer, ... ] }`

### Add a customer

`POST /api/customers` with `{ "name": "Ali Raza", "phone": "03001234567", "notes": "" }`

- `name` is required (400 if empty). `phone` and `notes` are optional.
- Reply `201`: `{ "customer": Customer }` (totals all 0).

### Get one customer (the Customer page)

`GET /api/customers/:id`

```json
{
  "customer": { "id": "...", "name": "...", "phone": "...", "notes": "", "archived": false },
  "totals": { "totalCredit": 1500, "totalPaid": 500, "balance": 1000 },
  "entries": [ Entry, ... ]
}
```

- `entries` are in date order, **oldest first** (so the running balance reads down the page). The client reverses them to show newest first.
- Voided entries stay in the list.

### Edit or archive a customer

`PATCH /api/customers/:id` with any of `{ name, phone, notes, archived }`

- Only the fields sent are changed. `name` cannot be empty. `archived` must be `true` or `false`.
- There is no delete route (rule 4).
- Reply: `{ "customer": Customer }`.

### Add a credit or a payment

`POST /api/customers/:id/entries` with

```json
{ "type": "credit", "amount": 450.25, "date": "2025-11-03", "note": "Rice" }
```

- `type`: `credit` or `payment`.
- `amount`: at least 0.01, at most 2 decimal places.
- `date`: a real calendar day, `YYYY-MM-DD`.
- `note`: **required for a credit** (the reason), optional for a payment.
- An archived customer cannot get entries (400, "Unarchive first").
- Reply `201`: `{ "entry": Entry }`.

### Void an entry

`POST /api/entries/:id/void` with `{ "reason": "Entered twice" }`

- `reason` is required.
- There is no edit and no delete. To fix a mistake: void the wrong entry, then add a correct one.
- Voiding twice gives 400 ("already voided"). Another shop's entry gives 404.
- Reply: `{ "entry": Entry }`.

## Not on the server yet

See `SERVER_TODO.md` for the full list. The main ones:

- Maximum lengths (name, notes, reason, void reason), a maximum amount, no future dates.
- Customer phone check (11 digits starting with `03`, saved without dashes).
- Starting balance when adding a customer (the client currently sends a normal credit called "Previous balance").
- `GET /api/entries/reasons` (each shop's most used reasons).
- Dashboard routes (`DASHBOARD_API.md`) and share-link routes (`SHARE_API.md`).
- `req.body ?? {}` in every route, so a request with no body gives a 400 and not a 500.
