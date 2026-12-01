# Dashboard API (what the Dashboard screen needs from the server)

Guide Chapter 11 (server steps: Partner B). The Dashboard screen is already built against this. Fatimah: please build these two routes exactly like this, or tell Prabha what changes.

Both routes need login and a chosen shop (same `requireAuth` + `req.shopId` as the customer routes). Every query must be limited to `req.shopId`. Money is rupees with up to 2 decimals (`450.25`), like the other routes.

**Use the same balance helper (`utils/balance.js`) as the customer list**, so the dashboard and the list can never disagree. Voided entries are never counted.

## 1. Summary

`GET /api/dashboard`

Look at the shop's **active** (not archived) customers, get their balances, and reply `200`:

```json
{
  "totalOutstanding": 100250.5,
  "customerCount": 12,
  "owingCount": 4,
  "topDebtors": [
    { "id": "665f...", "name": "fatimah", "balance": 96000 },
    { "id": "665f...", "name": "divya",   "balance": 3000 }
  ]
}
```

- `totalOutstanding`: the sum of the balances that are **above 0** (customers who paid in advance, balance below 0, are not subtracted).
- `customerCount`: how many active customers the shop has.
- `owingCount`: how many of them have a balance above 0.
- `topDebtors`: the customers with a balance above 0, largest first, at most **5**. Only `id`, `name` and `balance`.
- A shop with no customers gets `{ "totalOutstanding": 0, "customerCount": 0, "owingCount": 0, "topDebtors": [] }`.

Check: `totalOutstanding` must equal the sum of the positive balances shown in `GET /api/customers` (active customers).

## 2. Credit frequency report (requirement FR10)

`GET /api/dashboard/frequency?from=2026-11-01&to=2026-11-30`

- `from` and `to` are optional `YYYY-MM-DD` dates, inclusive. Leave one or both out for "no limit on that side".
- Wrong format, or `from` later than `to`: `400` `{ "message": "..." }` in plain words.
- Count each active customer's **credit** entries (`type: 'credit'`, not voided) whose `date` is inside the range. Sum their amounts too.
- Leave out customers with zero credits in the range.
- Rank by count (highest first), then by total amount (highest first). At most **20** rows.
- Attach the customer names with a second lookup (customers of this shop only).

Reply `200`:

```json
{
  "customers": [
    { "id": "665f...", "name": "divya", "count": 5, "total": 4200 },
    { "id": "665f...", "name": "fatimah", "count": 3, "total": 96000 }
  ]
}
```

Money in `total`: add up in paisa and send rupees, like the other routes.

### Starting balances are not purchases
When a customer is added with a starting balance, the client saves it as a normal credit with the note "Previous balance" (see `docs/SERVER_TODO.md`, item 3b). Once the `opening` flag exists, **leave `opening` entries out of this report**: a starting balance is not a time the customer took credit.

## 3. What the client does with it

- Hero card: `totalOutstanding`, and the line "`owingCount` of `customerCount` customers owe money". If `totalOutstanding` is 0 it says "Nobody owes anything right now."
- "Who owes the most": the `topDebtors`, each row links to `/customers/:id`, with a small bar showing the size compared with the largest.
- "Who takes credit most often": the `customers` list with two date boxes. Changing either date asks the server again with `?from=&to=` (only the dates that are filled in are sent).
- An empty list shows a friendly message, not a blank space.

## 4. Test list (from the guide, 11.3)

1. Three customers with different balances: the top debtors order matches the balances.
2. Pay one customer in full: they drop off the list.
3. Void a credit: the total drops by that amount.
4. Use the date filters: entries outside the range are not counted.
5. Add up the customer-list balances by hand: the dashboard total matches.
