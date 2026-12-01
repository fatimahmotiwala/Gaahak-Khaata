const express = require('express');
const Shop = require('../models/Shop');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Add another shop for the same owner
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ message: 'Shop name is required' });
    const shop = await Shop.create({ owner: req.ownerId, name });
    res.status(201).json({ shop: { id: shop._id, name: shop.name } });
  } catch (err) { next(err); }
});

module.exports = router;
