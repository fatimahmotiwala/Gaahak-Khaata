# Gaahak Khaata

**Aapka khaata, ab digital.** A mobile-first credit ledger for small shopkeepers (kiryana stores, tailors, pharmacies, mobile shops) and their regular customers. It replaces the paper notebook with a record that is accurate, private and hard to dispute.

Built by **Team CookieMonsters** for **CS370 Web & Mobile Development**, with the MERN stack.

> Live app: https://gaahak-khaata.onrender.com/login

## The problem

Shopkeepers give goods on credit and write it in a paper notebook. Paper gets lost or wet, customers dispute amounts and there is no dated proof, and nobody can quickly see who owes the most.

## What it does

- **Sign up and log in** with a phone number and a 6 to 10 digit PIN. Each shop sees only its own data.
- **Customers:** add, edit, search by name or phone, show only those who owe, archive (never delete).
- **Credit and payments:** amount, date and a reason. Quick-pick reason buttons mean less typing.
- **Automatic balance:** always calculated from the entries, never typed in. Payments are matched to the oldest credits first (FIFO), so each credit shows how much is still unpaid.
- **Full history:** every entry with its date, amount, reason and running balance, with a date-range filter.
- **Void, not delete:** a wrong entry is voided with a reason. It stays visible but no longer counts, so the record stays honest.
- **Dashboard:** total owed, customers who owe, top debtors (sortable) and money collected in a date range.
- **Shareable statement:** a private, read-only link a customer opens with no account. Share it by WhatsApp or copy it.
- **Three languages:** English, Urdu (right-to-left) and Roman Urdu.
- **Mobile-first:** large tap areas and a bottom sheet for forms. Laptop layout from 900px up.

## Tech stack

| Part | Tools |
|---|---|
| Client | React 19, React Router 7, Vite 8, plain CSS (no UI library, no axios) |
| Server | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB (MongoDB Atlas) |
| Security | bcryptjs (PIN hashing), jsonwebtoken (login tokens), express-rate-limit (login limit), helmet (security headers) |
| Config | dotenv |
| Hosting | One Render web service. Express serves the API and the built React app |

## Project structure

```
Gaahak-Khaata/
├── client/                 React app (Vite)
│   ├── index.html
│   ├── vite.config.js      dev proxy: /api -> http://localhost:5000
│   └── src/
│       ├── main.jsx, App.jsx   entry point and all routes
│       ├── api.js              the one place that calls the server
│       ├── i18n.js             English / Urdu / Roman Urdu word lists
│       ├── index.css           all styling
│       ├── pages/              Login, Signup, ChooseShop, Dashboard,
│       │                       Customers, CustomerPage, Statement
│       ├── components/         Field, BottomSheet, BottomNav, TopBar,
│       │                       CustomerForm, EntryForm, ShareBox, States ...
│       ├── context/            AuthProvider, LanguageProvider
│       ├── hooks/              useAuth, useLanguage, useDebouncedValue
│       └── utils/              format, validation, reasons, text, storage
├── server/                 Express API
│   ├── server.js           app setup, routes, production static serving
│   ├── db.js               MongoDB connection
│   ├── models/             Owner, Shop, Customer, Entry
│   ├── routes/             auth, shops, customers, entries, dashboard, statements
│   ├── middleware/         auth (token check), errorHandler
│   └── *-test.js, smoke.js API tests
└── docs/                   API contract and guides (see below)
```

## Run it on your computer

You need **Node.js 22** and a MongoDB database (a free MongoDB Atlas cluster works).

**1. Server**

```
cd server
npm install
```

Create `server/.env`:

```
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=a-long-random-string
PORT=5000
```

Then start it:

```
npm run dev
```

**2. Client** (in a second terminal)

```
cd client
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173). The client sends every `/api` request to the server on port 5000.

## Run the tests

With the server running, from the `server` folder:

```
node smoke.js
node dashboard-test.js
node share-test.js
```

Each script talks to the running API (set `BASE` if it is not on port 5000). `npm test` runs `node --test`.

## Deploy (one Render service)

Express serves both the API and the finished React app, so there is a single address and no CORS setup.

| Setting | Value |
|---|---|
| Build command | `cd client && npm install --include=dev && npm run build && cd ../server && npm install` |
| Start command | `cd server && npm start` |
| Environment | `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (a new long random string), `NODE_VERSION=22` |

In Atlas, allow network access from `0.0.0.0/0` (fine for a course project). A free Render service sleeps when idle, so open it a few minutes before a demo. Full steps are in [`docs/DEPLOY.md`](docs/DEPLOY.md).

## API at a glance

All routes start with `/api`. Everything except login, register and the public statement needs `Authorization: Bearer <token>`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/select-shop`, `GET /auth/me` |
| Shops | `POST /shops` |
| Customers | `GET /customers`, `POST /customers`, `GET /customers/:id`, `PATCH /customers/:id` |
| Entries | `POST /customers/:id/entries`, `POST /entries/:id/void`, `GET /entries/reasons` |
| Share | `POST /customers/:id/share`, `DELETE /customers/:id/share`, public `GET /statements/:token` |
| Dashboard | `GET /dashboard`, `GET /dashboard/collected` |


## Design decisions

- **Login is two steps.** The owner logs in, then picks a shop. Each step returns its own token, and the shop is always read from the token, never from the request.
- **Private by default.** A customer or entry from another shop returns `404`, not `403`, so ids cannot be probed.
- **Money is stored as whole paisa** and sent as rupees with up to two decimals, so there are no rounding errors.
- **Balance is never stored.** It is calculated from the non-voided entries each time it is read.
- **Nothing is deleted.** Entries are voided with a reason and customers are archived.
- **Share links** use a random 48-character token. Customers see a read-only statement and nothing else.
- **PINs are hashed** with bcrypt and login attempts are rate-limited.

## Known limits

- There is no forgot-PIN or reset flow yet.
- The quick-pick reasons come from the server in English only.
- There is no maximum amount per entry yet.
- Urdu and Roman Urdu wording has not been reviewed by a native speaker.

## Team

**CookieMonsters**

- **Prabha**: React client (screens, forms, language support, dashboard, share and WhatsApp button)
- **Fatimah**: Express and MongoDB server (auth, models, routes, share links, dashboard)

The two halves meet at the API documents in `docs/`.
