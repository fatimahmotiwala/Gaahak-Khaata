# Dashboard API (what the server does, and what the screen shows)

Built by Fatimah in `server/routes/dashboard.js`. The client screen (`client/src/pages/Dashboard.jsx`) was changed to match it. Needs the login token **with a shop selected**, like every route in `CUSTOMERS_API.md`. Money is rupees with up to 2 decimals.

## 1. Summary

`GET /api/dashboard`

```json
{
  "totalOutstanding": 1981,
  "customerCount": 3,
  "owingCount": 2,
  "debtors": [
    { "id": "...", "name": "Ali Khan", "balance": 1730.5, "oldestUnpaidDate": "2026-12-06", "oldestUnpaidDays": 0 }
  ]
}
```

- Active (not archived) customers only. `customerCount` counts all of them, `owingCount` only those with a balance above 0.
- `debtors` lists **every** customer who owes money, biggest balance first (ties by name). Customers with 0 or an advance are not in it and not in `totalOutstanding`.
- `oldestUnpaidDate` / `oldestUnpaidDays`: the oldest credit that is still unpaid (payments are matched to the oldest credits first, FIFO).

Screen: the big "Total outstanding" card, then "Who owes money" with two buttons: **Largest amount** (the server's order) and **Oldest debt** (sorted in the browser by `oldestUnpaidDays`). Each row shows "Unpaid for N days".

## 2. Money collected

`GET /api/dashboard/collected?from=2026-11-01&to=2026-11-30` (both dates optional, both included)

```json
{ "totalCollected": 250, "paymentCount": 1 }
```

- Counts every payment of the shop (voided ones never, archived customers' payments yes).
- Bad dates give `400` with a message.

Screen: "Money collected" with two date boxes and a card showing the total and the number of payments.

## Changed from the first plan

The first plan had `topDebtors` (top 5) and a credit-frequency report (`/dashboard/frequency`). The server built `debtors` (everyone) and `/collected` instead, so the screen follows the server. If the team still wants the frequency report, it needs a new route and a new section on the screen.

## Notes

- A customer who paid in advance (balance below 0) is not in `debtors` and does not reduce `totalOutstanding`.
- Run `node dashboard-test.js` from the `server` folder (with the server running) to check both routes.
