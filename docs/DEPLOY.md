# Putting it online (guide Chapter 16, one Render service)

Express serves both the API and the finished React app, so there is one address and no CORS or API-address setting. The client always calls `/api/...` on its own address, and the share link is built from the page's own address, so nothing in the client needs changing.

Tested locally on 6 Dec 2026: the built client served by Express, signup, login, customers, share link and the public statement all worked, and refreshing a deep link (`/customers/<id>`, `/statement/<token>`) loaded the page.

## 1. The server change (already done)

`server/server.js` already has this block, after the `app.use('/api/...')` lines and before `app.use(errorHandler)`. Nothing to add:

```js
// Production: this one server also serves the finished React app (client/dist)
if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist));
  // Any page that is not an API call gets index.html, so refreshing /customers/123 or opening /statement/<token> works
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}
```

The app loads no outside scripts, so helmet's default security rules do not block anything. The only outside request is the Urdu font stylesheet from Google Fonts, which loads only when someone picks Urdu. If it cannot load, the phone's own Urdu font is used.

## 2. Try it on your laptop first (guide 16.1)

From the project root (Windows PowerShell):

```
cd client
npm install
npm run build
cd ..\server
$env:NODE_ENV="production"
npm start
```

Open http://localhost:5000, sign up, open a customer page and refresh it.

## 3. Render settings

| Setting | Value |
|---|---|
| Root directory | empty |
| Build command | `cd client && npm install --include=dev && npm run build && cd ../server && npm install` |
| Start command | `cd server && npm start` |
| Environment | `NODE_ENV=production`, `MONGO_URI` (Atlas, database `gaahak`), `JWT_SECRET` (a new long random string), `NODE_VERSION=22` |

Do not set the port. In Atlas, Network Access, allow `0.0.0.0/0` (course project only).

## 4. After it is live

- Open the live address on a phone with mobile data and run the manual test list.
- Make a share link on the live site and open it in a private window.
- A free Render service sleeps after a while, so open it 5 minutes before a demo.

## Before the demo or viva

- Check the live site once on a phone: sign up, add a customer, add a credit and a payment, create a share link and open it in a private window.
- Check the **Money collected** payment count on the dashboard matches the total.
- If the live site shows a blank page after a deploy, check that the build command ran `npm run build` and that `NODE_ENV=production` is set.
