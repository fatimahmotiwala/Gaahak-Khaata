const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const Owner = require('../models/Owner');
const Shop = require('../models/Shop');
const { requireAuth } = require('../middleware/auth');
const { PHONE_RE, text, cleanPhone, checkShopName, checkPhone, checkPin } = require('../utils/validate');

const router = express.Router();

const signToken = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

const shopList = async (ownerId) =>
  (await Shop.find({ owner: ownerId }).sort({ createdAt: 1 }).lean())
    .map((s) => ({ id: s._id, name: s.name }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: 'Too many attempts. Try again in 15 minutes.' }
});

// Creates the owner and their first shop. Token has ownerId only (no shop chosen yet).
router.post('/register', async (req, res, next) => {
  try {
    const shopName = text(req.body.shopName);
    const phone = cleanPhone(req.body.phone);
    // The login secret is a numeric PIN. The field keeps the name "password" so the client API does not change.
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    const problem = checkShopName(shopName) || checkPhone(phone) || checkPin(password, phone);
    if (problem) return res.status(400).json({ message: problem });

    const owner = await Owner.create({ phone, passwordHash: await bcrypt.hash(password, 10) });
    await Shop.create({ owner: owner._id, name: shopName });

    res.status(201).json({
      token: signToken({ ownerId: String(owner._id) }),
      phone: owner.phone,
      shops: await shopList(owner._id)
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Already registered' });
    next(err);
  }
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const phone = cleanPhone(req.body.phone);
    // Login does NOT check the PIN's format: accounts made before the PIN rule keep working.
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const owner = PHONE_RE.test(phone) ? await Owner.findOne({ phone }) : null;
    const ok = owner && await bcrypt.compare(password, owner.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Wrong phone or password' });

    res.json({
      token: signToken({ ownerId: String(owner._id) }),
      phone: owner.phone,
      shops: await shopList(owner._id)
    });
  } catch (err) { next(err); }
});

// Stage 2: the owner picks a shop and gets a token that includes shopId.
router.post('/select-shop', requireAuth, async (req, res, next) => {
  try {
    const shopId = text(req.body.shopId);
    // THE important line: the shop must belong to THIS owner (rule 1)
    const shop = mongoose.isValidObjectId(shopId)
      ? await Shop.findOne({ _id: shopId, owner: req.ownerId })
      : null;
    if (!shop) return res.status(404).json({ message: 'Shop not found' });

    res.json({
      token: signToken({ ownerId: req.ownerId, shopId: String(shop._id) }),
      shop: { id: shop._id, name: shop.name }
    });
  } catch (err) { next(err); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const owner = await Owner.findById(req.ownerId);
    if (!owner) return res.status(401).json({ message: 'Please log in' });
    const shops = await shopList(owner._id);
    const current = shops.find((s) => String(s.id) === req.shopId) || null;
    res.json({ phone: owner.phone, shops, shop: current });
  } catch (err) { next(err); }
});

module.exports = router;
