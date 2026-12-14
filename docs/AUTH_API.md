# Auth API: phone number and PIN, several shops per phone

Checked against `server/routes/auth.js`, `server/routes/shops.js`, `server/middleware/auth.js` and `server/utils/validate.js`. The client (`Login.jsx`, `Signup.jsx`, `ChooseShop.jsx`, `AuthProvider.jsx`) is built to expect exactly this.

## How it works

- Shopkeepers sign up and log in with their **phone number and a PIN** (no email).
- The PIN is sent in a field called `password`. The name stayed so the API did not have to change.
- **One phone number can own several shops.** After login the shopkeeper picks which shop's ledger to open.

## Data model

| Collection | Fields |
|---|---|
| **Owner** (the person) | `phone` (unique, 11 digits like `03001234567`), `passwordHash` (bcrypt, never the PIN itself) |
| **Shop** | `owner` (Owner id), `name` |
| Customer, Entry | They belong to a **shop**, not to an owner |

Customers, entries, the dashboard and the share link all work inside one shop.

## The token

Two stages, one JWT format, valid for **7 days**. The payload holds `ownerId` and, once a shop is chosen, `shopId`.

- After **register / login**: token has `ownerId` only (no shop chosen yet).
- After **select-shop**: token has `ownerId` **and** `shopId`.

The client always sends the latest token as `Authorization: Bearer <token>`.

Middleware (`middleware/auth.js`):

- `requireAuth` reads the token and sets `req.ownerId`, and `req.shopId` only if the token has one. A missing, wrong or expired token gives **401** `"Please log in"`.
- `requireShop` is added on every shop route (customers, entries, dashboard). If there is no `req.shopId` it answers **400** `"Choose a shop first"`.

The shop always comes from the token, never from the request body or URL.

## Rules for input

All checks are in `utils/validate.js`. The same numbers are in `client/src/utils/validation.js` and the error texts in `client/src/i18n.js`, so change them in both places.

| Field | Rule |
|---|---|
| `shopName` | Required, at most **75** characters |
| `phone` | 11 digits starting with `03`. Dashes and spaces are removed first, so `0300-123 4567` is saved as `03001234567` |
| PIN (`password`) | **Digits only, 6 to 10 long**, and it cannot be the phone number or any run of digits taken from it |

Anything that is not a plain string is turned into an empty string, which blocks injected objects such as `{ "$gt": "" }`.

## Endpoints

All errors look like `{ "message": "..." }`.

| Endpoint | Token needed | Send | Get back |
|---|---|---|---|
| `POST /api/auth/register` | none | `{ shopName, phone, password }` | `201` `{ token, phone, shops: [{ id, name }] }` (creates the owner **and** their first shop) |
| `POST /api/auth/login` | none | `{ phone, password }` | `{ token, phone, shops: [{ id, name }] }` |
| `POST /api/auth/select-shop` | any valid token | `{ shopId }` | `{ token, shop: { id, name } }` (new token that includes `shopId`) |
| `GET /api/auth/me` | any valid token | nothing | `{ phone, shops: [...], shop: { id, name } or null }` |
| `POST /api/shops` | any valid token | `{ name }` | `201` `{ shop: { id, name } }` (adds another shop for the same owner) |

Notes:

- `select-shop` also works with a token that **already has** a `shopId`, so the shopkeeper can switch shops without logging in again.
- Duplicate phone on register: **409** `"Already registered"`.
- Bad input on register or add shop: **400** with the message from the table above.
- Wrong phone or wrong PIN on login: **401** `"Wrong phone or password"`. It is the same message for both, so nobody can find out which phones are registered.
- Login does **not** check the PIN's format, so an account made before the PIN rule still works.
- Login is **rate limited**: 10 attempts per 15 minutes, then `"Too many attempts. Try again in 15 minutes."`
- A shop id that is not valid, or belongs to another owner: **404** `"Shop not found"`.

## Not built yet

- **Forgot PIN / reset.** There is no way to recover a lost PIN. A fair first version is a "Change PIN" screen for a logged-in owner plus a one-time recovery code shown at signup. It needs a new route on the server and a new screen on the client.
- Logging out only clears the token in the browser. There is no server-side logout, so a token stays valid until it expires.
