const mongoose = require('mongoose');
const Entry = require('../models/Entry');

const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

// Job 1: totals for every customer of a shop, in one query. Voided entries are ignored.
async function totalsForShop(shopId) {
  const rows = await Entry.aggregate([
    // THE TRAP: aggregation does not convert the id string for you. Without
    // new ObjectId(...), nothing matches and every balance silently shows 0.
    { $match: { shop: new mongoose.Types.ObjectId(shopId), voided: false } },
    { $group: {
        _id: '$customer',
        totalCredit: { $sum: { $cond: [{ $eq: ['$type', 'credit'] }, '$amount', 0] } },
        totalPaid:   { $sum: { $cond: [{ $eq: ['$type', 'payment'] }, '$amount', 0] } }
    } }
  ]);
  const map = {};
  for (const r of rows) {
    map[String(r._id)] = { totalCredit: r.totalCredit, totalPaid: r.totalPaid,
                           balance: r.totalCredit - r.totalPaid };
  }
  return map;
}

// A customer with no entries is not in that map, so default to zero.
function totalsFor(map, customerId) {
  return map[String(customerId)] || { totalCredit: 0, totalPaid: 0, balance: 0 };
}

// Job 2: one customer's history with a running balance. Voided rows stay but change nothing.
// Pass plain objects (use .lean() in the query), already filtered to one customer.
function buildHistory(entries) {
  let credit = 0, paid = 0;
  const rows = [...entries].sort(byDate).map((e) => {
    if (!e.voided) {
      if (e.type === 'credit') credit += e.amount; else paid += e.amount;
    }
    return { ...e, runningBalance: credit - paid };
  });
  return { rows, totalCredit: credit, totalPaid: paid, balance: credit - paid };
}

// Job 3: FIFO. Gives every credit its status. Nothing is stored.
function allocateCredits(entries) {
  const active = entries.filter((e) => !e.voided);
  let paid = active.filter((e) => e.type === 'payment').reduce((s, e) => s + e.amount, 0);
  return active.filter((e) => e.type === 'credit').sort(byDate).map((c) => {
    const applied = Math.min(paid, c.amount);
    paid -= applied;
    const remaining = c.amount - applied;
    return { ...c, paidAmount: applied, remaining,
             status: remaining === 0 ? 'paid' : applied > 0 ? 'partial' : 'unpaid' };
  });
}

// Credits still (partly) unpaid, for the public statement
function unpaidCredits(entries) {
  return allocateCredits(entries).filter((c) => c.remaining > 0);
}

module.exports = { totalsForShop, totalsFor, buildHistory, allocateCredits, unpaidCredits };
