# Auth API: phone number login, several shops per phone

This replaces the register / login part of Chapter 7.3 of the build guide.
The client (screens) is already built to expect exactly this.

## What changed and why

- Shopkeepers sign up and log in with their **phone number only** (no email).
- **One phone number can own several shops.** After login the shopkeeper picks which shop's ledger to open.

## Suggested data model

| Collection | Fields |
|---|---|
| **Owner** (the person) | `phone` (unique, 11 digits like `03001234567`), `passwordHash` |
| **Shop** | `owner` (Owner id), `name` |
| Customer, Entry | unchanged. They still belong to a **shop** |

Everything else (customers, entries, dashboard) keeps using the **shop**, exactly as before.

## The token

Two stages, one JWT format. The payload holds `ownerId` and, once a shop is chosen, `shopId`.

- After **register / login**: token has `ownerId` only (no shop chosen yet).
- After **select-shop**: token has `ownerId` **and** `shopId`.

The client always sends the latest token as `Authorization: Bearer <token>`.

The login-check middleware should set `req.owner` from the token, and `req.shop` **only if `shopId` is in it**.
The shop's routes (customers, entries, dashboard) need a shop:
if `req.shop` is missing, answer **400** `"Choose a shop first"`.
Also check the shop really belongs to that owner when selecting it.

## Endpoints

All errors look like `{ "message": "..." }` (already how errorHandler works).

| Endpoint | Token needed | Send | Get back |
|---|---|---|---|
| `POST /api/auth/register` | none | `{ shopName, phone, password }` | `{ token, phone, shops: [{ id, name }] }` (creates the owner **and** their first shop) |
| `POST /api/auth/login` | none | `{ phone, password }` | `{ token, phone, shops: [{ id, name }] }` |
| `POST /api/auth/select-shop` | any valid token | `{ shopId }` | `{ token, shop: { id, name } }` (new token that includes `shopId`) |
| `GET /api/auth/me` | any valid token | nothing | `{ phone, shops: [...], shop: { id, name } or null }` |
| `POST /api/shops` | any valid token | `{ name }` | `{ shop: { id, name } }` (adds another shop for the same owner) |

Notes:
- `select-shop` must work with a token that **already has** a `shopId`, so the shopkeeper can switch shops without logging in again.
- Phone arrives already cleaned to 11 digits (`03XXXXXXXXX`). Still check it on the server (rule 6).
- Duplicate phone on register: **409** `"This phone number is already registered"`.
- Wrong phone or password on login: **same message for both**, `"Wrong phone number or password"`, status 401.
- If the shop id belongs to another owner: **404** `"Not found"`.
- Keep the rate limit on login and the NoSQL-injection check (turn `phone` into a plain string).

## Open question for both of us

Shopkeepers may not be comfortable with a password. A **4 to 6 digit PIN** would be easier to remember.
The guide says 8+ characters. Decide together; it only changes validation on the server and one input on the login screen.
