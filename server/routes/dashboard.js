const express = require('express');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Entry = require('../models/Entry');
const { requireAuth, requireShop } = require('../middleware/auth');
const { totalsForShop, totalsFor, unpaidCredits } = require('../utils/balance');
const { toRupees } = require('../utils/money');
const { readDateRange, todayInPakistan, daysBetween } = require('../utils/validate');

const router = express.Router();

// Logged in AND a shop chosen, for every route in this file
router.use(requireAuth, requireShop);

// Every money total below is added up in whole paisa and converted to rupees only when it is sent.

// ---- 1. Summary: total owed, counts, and EVERY customer who owes money
// GET /api/dashboard
// Active (not archived) customers only. Uses the same balance helper as the customer list, so the two agree.
// Customers with a balance of 0, or below 0 (paid in advance), are not in the list and not in the total.
router.get('/', async (req, res, next) => {
  try {
    const [customers, totalsMap] = await Promise.all([
      Customer.find({ shop: req.shopId, archived: false }).select('name').lean(),
      totalsForShop(req.shopId)
    ]);

    const owing = customers
      .map((c) => ({ id: c._id, name: c.name, balance: totalsFor(totalsMap, c._id).balance }))
      .filter((c) => c.balance > 0);

    // The oldest credit that is still (even partly) unpaid, per customer.
    // One query for all of their entries, then the FIFO helper (the same one the statement uses) per customer.
    const entries = owing.length === 0 ? [] : await Entry.find({
      shop: req.shopId, customer: { $in: owing.map((c) => c.id) }, voided: false
    }).select('customer type amount date').lean();

    const byCustomer = new Map();
    for (const e of entries) {
      const key = String(e.customer);
      if (!byCustomer.has(key)) byCustomer.set(key, []);
      byCustomer.get(key).push(e);
    }

    const today = todayInPakistan();
    const debtors = owing
      .map((c) => {
        const oldest = unpaidCredits(byCustomer.get(String(c.id)) || [])[0];
        const date = oldest ? oldest.date : null;
        return {
          id: c.id, name: c.name, balance: c.balance,
          oldestUnpaidDate: date,                                            // YYYY-MM-DD
          oldestUnpaidDays: date ? Math.max(0, daysBetween(date, today)) : null
        };
      })
      .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));  // owes most first

    res.json({
      totalOutstanding: toRupees(debtors.reduce((sum, d) => sum + d.balance, 0)),
      customerCount: customers.length,
      owingCount: debtors.length,
      debtors: debtors.map((d) => ({ ...d, balance: toRupees(d.balance) }))
    });
  } catch (err) { next(err); }
});

// ---- 2. Payments collected
// GET /api/dashboard/collected?from=2026-11-01&to=2026-11-30   (both optional, both inclusive)
// Real money that came in, so it counts every payment of this shop (even from an archived customer). Voided ones never.
router.get('/collected', async (req, res, next) => {
  try {
    const range = readDateRange(req.query);
    if (range.error) return res.status(400).json({ message: range.error });

    const match = { shop: new mongoose.Types.ObjectId(req.shopId), type: 'payment', voided: false };
    if (range.from || range.to) {
      match.date = {};                                 // dates are YYYY-MM-DD text, so $gte / $lte work
      if (range.from) match.date.$gte = range.from;
      if (range.to) match.date.$lte = range.to;
    }

    const rows = await Entry.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);
    const r = rows[0] || { total: 0, count: 0 };
    res.json({ totalCollected: toRupees(r.total), paymentCount: r.count });
  } catch (err) { next(err); }
});

module.exports = router;