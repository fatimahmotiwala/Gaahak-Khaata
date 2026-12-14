# Share link API (what the client needs from the server)

Guide Chapter 12. The server routes are built (`customers.js` share routes and `statements.js`) and the client screens work with them: tested end to end on 6 Dec 2026, and again after the integration was merged.

Money is rupees with up to 2 decimals (`450.25`), like the other routes.

## How it works

1. The shopkeeper taps **Create share link**. The server makes a random token and saves it on the customer (`shareToken`, already in the Customer model).
2. The client builds the link itself: `<site address>/statement/<token>` (for example `http://localhost:5173/statement/ab12...`).
3. The customer opens the link. The public page asks the server for the statement with the token. No login.
4. The shopkeeper can replace the link (the old one stops working at once) or turn it off.

## 1. Private routes (login + shop chosen, like the other customer routes)

All three find the customer with the same "only if it belongs to THIS shop" helper (`findOwnedCustomer`). Wrong id or another shop's customer gives 404 `{ "message": "Customer not found" }`.

### Show the token on the customer page
`GET /api/customers/:id` (already exists). **Add one field to `customer`:**

```json
{ "customer": { "id": "...", "name": "...", "phone": "...", "notes": "...", "archived": false,
                "shareToken": "a3f0...48 characters" }, "totals": { }, "entries": [ ] }
```

- `shareToken` is the token string, or `null` if there is no active link.
- The token is `select: false` on the model, so load it explicitly for this one route only. **Do not** put it in the customer list (`GET /api/customers`), in `POST`/`PATCH` replies, or anywhere else.

### Create or replace the link
`POST /api/customers/:id/share` (no body)

- Make a new token with `crypto.randomBytes(24).toString('hex')` (24 random bytes = 48 characters). Never `Math.random`, never the customer id.
- Save it on the customer. If there was an old token it is overwritten, so the old link stops working immediately.
- Works for an archived customer too (they may still want to look at the account).
- Reply `200`: `{ "shareToken": "a3f0..." }`

### Turn the link off
`DELETE /api/customers/:id/share`

- Set the token to `null` (remove it). The old link stops working.
- Reply `200`: `{ "shareToken": null }`. Calling it when there is no link is fine (same reply).

## 2. Public route (NO login)

`GET /api/statements/:token`

Mount it in `server.js` **without** `requireAuth`, for example `app.use('/api/statements', require('./routes/statements'))`.

Rules:
- If the token is not exactly 48 hex characters, or no customer has it: `404` `{ "message": "This statement link is not valid" }`. Same message for wrong, replaced and switched-off links (don't say which).
- Rate limit this route (for example 60 requests a minute per visitor).
- Send `Cache-Control: no-store` so an old balance is never shown.
- Build the reply field by field (never send the customer or entry documents). Do not include ids, phone numbers, notes, or anything about other customers.
- Leave **voided** entries out completely.

Reply `200`:

```json
{
  "shopName": "Shop N Go",
  "customerName": "Ali Khan",
  "date": "2026-12-01",
  "unpaid": [
    { "date": "2026-10-01", "note": "ration", "amount": 500, "remaining": 100 },
    { "date": "2026-10-05", "note": "dawa",   "amount": 300, "remaining": 300 }
  ],
  "payments": [
    { "date": "2026-10-20", "amount": 400 }
  ],
  "totalOwed": 400,
  "advance": 0
}
```

- `date`: today on the server, `YYYY-MM-DD` ("statement as of").
- `unpaid`: only credits that still have something remaining (use the FIFO helper `allocateCredits`: status `unpaid` or `partial`). `amount` = the full credit, `remaining` = what is still unpaid. The client shows "Rs 100 of Rs 500" when `remaining` is less than `amount`. Oldest first.
- `payments`: payments only, with date and amount (no note). Newest first.
- `totalOwed`: the customer's balance if it is above 0, otherwise `0`.
- `advance`: how much they paid in advance if the balance is below 0 (as a positive number), otherwise `0`.
- If nothing is owed and no advance, the client shows "Nothing unpaid, shukriya!".

## 3. What the client does with it

- Share box (customer page): shows **Create share link**; once `customer.shareToken` exists it shows the link in a read-only box with **Copy**, **WhatsApp**, **New link** and **Turn off** (the last two ask "are you sure?" first).
- Public page `/statement/:token`: calls `GET /api/statements/:token`. A `404` shows a friendly "this link is not valid" message. It also adds a "do not index" tag so search engines skip it.

## WhatsApp button (client only)

The **WhatsApp** button needs nothing from the server. It is a plain link, `https://wa.me/<92 number>?text=<message>`, built in the browser from the customer's phone (`whatsappLink` in `client/src/utils/format.js`) and the share link. It opens WhatsApp with the chat and the message ready, and the shopkeeper taps Send. WhatsApp does not let a website send a message by itself without the paid Business API.

## 4. Test list (from the guide, 12.5)

1. Create a link for a customer with two credits and one payment. The unpaid list matches the FIFO table.
2. Open it in a private window. It works without logging in.
3. Change one character of the token. `404` "not valid".
4. Void an entry and refresh the public page. The entry disappears and the total changes.
5. Click **New link**. The old link fails, the new one works.
6. Click **Turn off**. The link stops working.
7. Open the Network tab. Check that nothing in the reply should be hidden from the customer (no ids, no phones).
