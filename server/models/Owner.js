const mongoose = require('mongoose');

const ownerSchema = new mongoose.Schema({
  phone:        { type: String, required: true, unique: true, trim: true, match: /^\d{11}$/ },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Owner', ownerSchema);
