# Server to-do list (status after the 6 Dec 2026 integration)

This file started as a list of things the client did alone. Fatimah has now built almost all of it, and the client was changed to match. Everything below was tested by running the real server code with the client.

## Done

| Item | Where |
|---|---|
| Shop name max 75 (register and add shop) | `utils/validate.js` |
| PIN of 6 to 10 digits, not the phone number or part of it (the field is still called `password`) | `checkPin` |
| Owner and customer phone: 11 digits starting `03`, saved without dashes | `cleanPhone`, `checkPhone` |
| Customer name max 50, notes max 300 | `customers.js` |
| Void reason max 100, no future dates (Pakistan time) | `entries.js`, `customers.js` |
| `GET /api/entries/reasons` (each shop's most used reasons) | `entries.js`, `utils/reasons.js` |
| Missing request body no longer crashes | `server.js` |
| Dashboard summary and money collected | `dashboard.js`, see `DASHBOARD_API.md` |
| Share link (create, replace, turn off) and the public statement | `customers.js`, `statements.js`, see `SHARE_API.md` |
| `docs/CUSTOMERS_API.md` brought up to date | this repo |

## Still open (small, none of them stops the app)

1. **Starting balance in one request.** The client still sends two requests: `POST /customers`, then a credit with the note "Previous balance" (in the language of the moment). The server already keeps that note out of the quick-pick reasons. A cleaner way is an optional `openingBalance` on `POST /customers` plus an `opening: true` flag on the entry. Not needed for the demo.
2. **Upper limit on an amount** (for example Rs 10,000,000). The client box allows 12 characters, the server has no maximum.
3. **Customer name in Urdu** (`nameUr`): decided not to do it. Names are shown as typed.
4. **Credit-frequency report** from the first plan was replaced by "Money collected". Only add it if the team wants it back.
5. **Deployment:** the server must also serve the built client. See `DEPLOY.md`.
