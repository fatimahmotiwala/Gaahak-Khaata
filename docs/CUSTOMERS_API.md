# Customers API (what the client screens expect)

For Fatimah. Same style as AUTH_API.md. Tell me if you want to change any name or shape and I will change the client.

All routes need the login token (`Authorization: Bearer <token>`) **with a shop selected** (the token from `select-shop`).
The shop always comes from the token, never from the request body or URL (rule 1).
Errors are `{ "message": "..." }` with 400 bad input, 401 not logged in, 404 not found, 409 already exists.
Money is whole rupees (integers).

## List customers

`GET /api/customers?search=ali&owing=true&archived=true`

- `search` (optional): case-insensitive "contains" match on name OR phone. Escape regex special characters.
- `owing=true` (optional): only customers whose balance is greater than 0.
- `archived=true` (optional): only archived customers. If it is missing, only active (not archived) customers.
- Never send the share token in the list.

Reply:

```json
{
  "customers": [
    {
      "id": "665f...",
      "name": "Ali Raza",
      "phone": "03001234567",
      "notes": "",
      "archived": false,
      "totalCredit": 1500,
      "totalPaid": 500,
      "balance": 1000
    }
  ]
}
```

- `balance = totalCredit - totalPaid`, ignoring voided entries (computed, never stored).
- A negative balance means the customer paid in advance.
- A customer with no entries has all three at 0.
- Sort by name (A to Z) for now.

## Add a customer

`POST /api/customers` with `{ "name": "Ali Raza", "phone": "03001234567", "notes": "" }`

- `name` is required (400 if empty). `phone` and `notes` are optional (the client sends `""` when empty).
- Reply `201` with `{ "customer": { ...same shape as one list item, totals 0 } }`.

## Edit or archive a customer

`PATCH /api/customers/:id` with any of `{ name, phone, notes, archived }`

- Only update the fields that were sent. There is no delete route (rule 4).
- Reply `{ "customer": { ... } }`.
- If the id is not a valid id, or belongs to another shop: `404 { "message": "Customer not found" }` (not 403).

## Get one customer (needed for the Customer page, built next)

`GET /api/customers/:id`

```json
{
  "customer": { "id": "...", "name": "...", "phone": "...", "notes": "", "archived": false },
  "totals": { "totalCredit": 1500, "totalPaid": 500, "balance": 1000 },
  "entries": [
    { "id": "...", "type": "credit", "amount": 1500, "date": "2025-11-03", "note": "Rice", "voided": false, "voidReason": "", "runningBalance": 1500 }
  ]
}
```

- `entries` are in date order, oldest first. Voided entries stay in the list but do not change `runningBalance`.
- `date` is a plain `"YYYY-MM-DD"` string.
