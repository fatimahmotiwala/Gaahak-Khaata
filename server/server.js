require('dotenv').config(); // must be first

const express = require('express');
const helmet = require('helmet');
const connectDB = require('./db');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(helmet());
app.use(express.json());

app.use((req, res, next) => { req.body = req.body ?? {}; next(); });

app.get('/api/health', (req, res) => res.send('ok'));

// ---- routes go here (auth, customers, entries, dashboard, statement) ----
app.use('/api/auth', require('./routes/auth'));
app.use('/api/shops', require('./routes/shops'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/entries', require('./routes/entries'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/statements', require('./routes/statements'));   // PUBLIC: no login, the token is the key

// Production: this one server also serves the finished React app (client/dist)
if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist));
  // Any page that is not an API call gets index.html, so refreshing /customers/123 or opening /statement/<token> works
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler); // always last

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});