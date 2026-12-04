const express = require('express');
const rateLimit = require('express-rate-limit');
const Customer = require('../models/Customer');
const Shop = require('../models/Shop');
const Entry = require('../models/Entry');
const { buildHistory, unpaidCredits } = require('../utils/balance');
const { toRupees } = require('../utils/money');
const { todayInPakistan } = require('../utils/validate');

const router = express.Router();

// This file is PUBLIC: there is no requireAuth here on purpose. The token in the link is the only key.

// Someone hammering the page (or trying to guess links) is slowed down: 60 requests a minute per visitor
router.use(rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  message: { message: 'Too many requests. Please try again in a minute.' }
}));

// Never let a browser or proxy keep an old balance
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

const TOKEN_RE = /^[0-9a-f]{48}$/;                       // exactly what randomBytes(24).toString('hex') makes
const notValid = (res) => res.status(404).json({ message: 'This statement link is not valid' });

// GET /api/statements/:token
// Wrong, replaced and switched-off links all give the same answer, so nobody can tell which it was.
router.get('/:token', async (req, res, next) => {
  try {
    const token = req.params.token;
    if (!TOKEN_RE.test(token)) return notValid(res);

    const customer = await Customer.findOne({ shareToken: token }).select('name shop').lean();
    if (!customer) return notValid(res);

    const [shop, entries] = await Promise.all([
      Shop.findById(customer.shop).select('name').lean(),
      // Voided entries never leave the server. Oldest first, so the FIFO result is the same every time.
      Entry.find({ shop: customer.shop, customer: customer._id, voided: false })
        .select('type amount date note').sort({ date: 1, createdAt: 1 }).lean()
    ]);

    const { balance } = buildHistory(entries);

    // Built field by field: no ids, no phone, no customer notes, no other customers.
    res.json({
      shopName: shop ? shop.name : '',
      customerName: customer.name,
      date: todayInPakistan(),
      unpaid: unpaidCredits(entries).map((c) => ({
        date: c.date, note: c.note, amount: toRupees(c.amount), remaining: toRupees(c.remaining)
      })),
      payments: entries.filter((e) => e.type === 'payment').reverse()      // newest first
        .map((p) => ({ date: p.date, amount: toRupees(p.amount) })),
      totalOwed: balance > 0 ? toRupees(balance) : 0,
      advance: balance < 0 ? toRupees(-balance) : 0
    });
  } catch (err) { next(err); }
});

module.exports = router;