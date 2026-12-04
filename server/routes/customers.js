const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Entry = require('../models/Entry');
const { requireAuth, requireShop } = require('../middleware/auth');
const { totalsForShop, totalsFor, buildHistory, allocateCredits } = require('../utils/balance');
const { toPaisa, toRupees } = require('../utils/money');
const {
  text, cleanPhone, checkCustomerName, checkOptionalPhone, checkCustomerNotes,
  isFutureDay
} = require('../utils/validate');


const router = express.Router();

// Protect the whole file once: logged in, AND a shop chosen
router.use(requireAuth, requireShop);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Shapes the client expects (id, not _id; only the listed fields).
// Money is stored as whole paisa and converted to rupees.paisa HERE, at the edge.
const customerBase = (c) => ({
  id: c._id, name: c.name, phone: c.phone, notes: c.notes, archived: c.archived
});
const customerDto = (c, t = { totalCredit: 0, totalPaid: 0, balance: 0 }) => ({
  ...customerBase(c),
  totalCredit: toRupees(t.totalCredit), totalPaid: toRupees(t.totalPaid), balance: toRupees(t.balance)
});
const entryDto = (e) => ({
  id: e._id, type: e.type, amount: toRupees(e.amount), date: e.date, note: e.note,
  voided: e.voided, voidReason: e.voidReason, runningBalance: toRupees(e.runningBalance),
  // extras (FIFO status) that the screens can ignore for now
  paidAmount: toRupees(e.paidAmount), remaining: toRupees(e.remaining), status: e.status
});

// True only for a real calendar day written YYYY-MM-DD (rejects 2026-02-31, 2026-13-01, 26-1-1)
function isRealDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

// The rule-1 helper. A customer is found only if it belongs to THIS shop.
// A nonsense id or another shop's customer both give null -> 'not found'.
// The share token is hidden by default. Only the one route that shows it passes { withToken: true }.
async function findOwnedCustomer(req, id, { withToken = false } = {}) {
  if (!mongoose.isValidObjectId(id)) return null;
  const query = Customer.findOne({ _id: id, shop: req.shopId });
  return withToken ? query.select('+shareToken') : query;
}

// List (optional ?search= ?owing=true ?archived=true)
router.get('/', async (req, res, next) => {
  try {
    const filter = { shop: req.shopId, archived: req.query.archived === 'true' };
    const search = text(req.query.search);          // text() also blocks injected objects
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');   // escaped, case-insensitive 'contains'
      filter.$or = [{ name: rx }, { phone: rx }];
    }
    const [customers, totalsMap] = await Promise.all([
      Customer.find(filter).sort({ name: 1 }).lean(),    // shareToken is never selected
      totalsForShop(req.shopId)
    ]);
    let result = customers.map((c) => customerDto(c, totalsFor(totalsMap, c._id)));
    if (req.query.owing === 'true') result = result.filter((c) => c.balance > 0);
    res.json({ customers: result });
  } catch (err) { next(err); }
});

// Add (the shop comes from the token, never from the body)
router.post('/', async (req, res, next) => {
  try {
    const name = text(req.body.name);
    const phone = cleanPhone(req.body.phone);     // saved without dashes or spaces
    const notes = text(req.body.notes);

    const problem = checkCustomerName(name) || checkOptionalPhone(phone) || checkCustomerNotes(notes);
    if (problem) return res.status(400).json({ message: problem });

    const customer = await Customer.create({ shop: req.shopId, name, phone, notes });
    res.status(201).json({ customer: customerDto(customer) });
  } catch (err) { next(err); }
});

// Get one, with totals and full history (running balance + FIFO status per credit)
router.get('/:id', async (req, res, next) => {
  try {
    const customer = await findOwnedCustomer(req, req.params.id, { withToken: true });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const entries = await Entry.find({ shop: req.shopId, customer: customer._id })
      .sort({ date: 1, createdAt: 1 }).lean();
    const { rows, totalCredit, totalPaid, balance } = buildHistory(entries);

    const status = new Map(allocateCredits(entries).map((c) => [String(c._id), c]));
    const history = rows.map((r) => {
      const s = status.get(String(r._id));
      return s ? { ...r, paidAmount: s.paidAmount, remaining: s.remaining, status: s.status } : r;
    });

    res.json({
      customer: { ...customerBase(customer), shareToken: customer.shareToken || null },   // the ONLY place it is sent
      totals: {
        totalCredit: toRupees(totalCredit), totalPaid: toRupees(totalPaid), balance: toRupees(balance)
      },
      entries: history.map(entryDto)
    });
  } catch (err) { next(err); }
});

// Edit or archive. Only fields that were sent change. There is no delete route.
router.patch('/:id', async (req, res, next) => {
  try {
    const customer = await findOwnedCustomer(req, req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const { name, phone, notes, archived } = req.body;
    // Check every sent field first, then change the customer (so a bad field never half-saves)
    const n = name !== undefined ? text(name) : undefined;
    const p = phone !== undefined ? cleanPhone(phone) : undefined;
    const nt = notes !== undefined ? text(notes) : undefined;
    const problem = (n !== undefined && checkCustomerName(n))
      || (p !== undefined && checkOptionalPhone(p))
      || (nt !== undefined && checkCustomerNotes(nt));
    if (problem) return res.status(400).json({ message: problem });

    if (n !== undefined) customer.name = n;
    if (p !== undefined) customer.phone = p;
    if (nt !== undefined) customer.notes = nt;
    if (archived !== undefined) {
      if (typeof archived !== 'boolean') return res.status(400).json({ message: 'archived must be true or false' });
      customer.archived = archived;
    }
    await customer.save();

    const totals = totalsFor(await totalsForShop(req.shopId), customer._id);
    res.json({ customer: customerDto(customer, totals) });
  } catch (err) { next(err); }
});

// Add a credit or a payment to a customer.
// Everything is re-checked here even though the form checks too (rule 6).
router.post('/:id/entries', async (req, res, next) => {
  try {
    const { type } = req.body;
    const date = text(req.body.date);
    const note = text(req.body.note);
    const amount = toPaisa(req.body.amount);   // rupees.paisa in, whole paisa out (null if invalid)

    if (type !== 'credit' && type !== 'payment') {
      return res.status(400).json({ message: 'Type must be credit or payment' });
    }
    if (amount === null) {
      return res.status(400).json({ message: 'Amount must be at least 0.01, with at most 2 decimal places' });
    }
    if (!isRealDay(date)) {
      return res.status(400).json({ message: 'Enter a valid date (YYYY-MM-DD)' });
    }
    if (isFutureDay(date)) {
      return res.status(400).json({ message: 'Date cannot be in the future' });
    }
    if (type === 'credit' && !note) {
      return res.status(400).json({ message: 'A reason is required for a credit' });
    }

    const customer = await findOwnedCustomer(req, req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    if (customer.archived) {
      return res.status(400).json({ message: 'This customer is archived. Unarchive first.' });
    }

    // shop comes from the token, customer from the checked lookup: never from the body
    const entry = await Entry.create({
      shop: req.shopId, customer: customer._id, type, amount, date, note
    });
    res.status(201).json({ entry: entryDto(entry.toObject()) });
  } catch (err) { next(err); }
});

// ---- Share link (Chapter 12). The public page itself is in routes/statements.js ----

// Create the link, or replace it (the old link stops working at once). Archived customers can have one too.
router.post('/:id/share', async (req, res, next) => {
  try {
    const customer = await findOwnedCustomer(req, req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // 24 random bytes from Node's secure generator = 48 hex characters (192 bits). Never Math.random, never the id.
    const shareToken = crypto.randomBytes(24).toString('hex');
    await Customer.updateOne({ _id: customer._id, shop: req.shopId }, { $set: { shareToken } });
    res.json({ shareToken });
  } catch (err) { next(err); }
});

// Turn the link off. Safe to call when there is no link.
router.delete('/:id/share', async (req, res, next) => {
  try {
    const customer = await findOwnedCustomer(req, req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // $unset (not null): the unique index ignores customers that have no token at all
    await Customer.updateOne({ _id: customer._id, shop: req.shopId }, { $unset: { shareToken: 1 } });
    res.json({ shareToken: null });
  } catch (err) { next(err); }
});

module.exports = router;
