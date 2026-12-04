const express = require('express');
const mongoose = require('mongoose');
const Entry = require('../models/Entry');
const { requireAuth, requireShop } = require('../middleware/auth');
const { toRupees } = require('../utils/money');
const { text, checkVoidReason } = require('../utils/validate');
const { reasonsPipeline } = require('../utils/reasons');

const router = express.Router();

// Logged in AND a shop chosen, for every route in this file
router.use(requireAuth, requireShop);

// Same shape the client expects (id, not _id)
const entryDto = (e) => ({
  id: e._id, type: e.type, amount: toRupees(e.amount), date: e.date, note: e.note,
  voided: e.voided, voidReason: e.voidReason
});

// This shop's most used credit reasons, most used first (at most 10), for the quick-pick buttons.
// Example reply: { "reasons": ["Sabzi", "Chai", "Ration"] }
router.get('/reasons', async (req, res, next) => {
  try {
    const rows = await Entry.aggregate(reasonsPipeline(req.shopId));
    res.json({ reasons: rows.map((r) => r.note) });
  } catch (err) { next(err); }
});

// Void an entry. There is deliberately no edit and no delete (rule 4):
// to fix a mistake, void the wrong entry and add a correct one.
router.post('/:id/void', async (req, res, next) => {
  try {
    const reason = text(req.body.reason);
    const problem = checkVoidReason(reason);
    if (problem) return res.status(400).json({ message: problem });

    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Entry not found' });

    // One atomic step: only matches an entry of THIS shop that is not voided yet,
    // so two quick taps cannot both succeed.
    const entry = await Entry.findOneAndUpdate(
      { _id: id, shop: req.shopId, voided: false },
      { voided: true, voidReason: reason, voidedAt: new Date() },
      { new: true }
    ).lean();

    if (!entry) {
      // Either it is not this shop's entry, or it was already voided
      const exists = await Entry.exists({ _id: id, shop: req.shopId });
      return exists
        ? res.status(400).json({ message: 'This entry is already voided' })
        : res.status(404).json({ message: 'Entry not found' });
    }

    res.json({ entry: entryDto(entry) });
  } catch (err) { next(err); }
});

module.exports = router;
