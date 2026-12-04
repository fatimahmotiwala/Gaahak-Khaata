const express = require('express');
const Shop = require('../models/Shop');
const { requireAuth } = require('../middleware/auth');
const { text, checkShopName } = require('../utils/validate');

const router = express.Router();

// Add another shop for the same owner
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const name = text(req.body.name);
    const problem = checkShopName(name);
    if (problem) return res.status(400).json({ message: problem });
    const shop = await Shop.create({ owner: req.ownerId, name });
    res.status(201).json({ shop: { id: shop._id, name: shop.name } });
  } catch (err) { next(err); }
});

module.exports = router;
