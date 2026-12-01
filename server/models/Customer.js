const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  shop:     { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  name:     { type: String, required: true, trim: true },
  phone:    { type: String, trim: true, default: '' },
  notes:    { type: String, trim: true, default: '' },
  archived: { type: Boolean, default: false },
  shareToken: { type: String, select: false }   // Chapter 12; hidden from queries by default
}, { timestamps: true });

module.exports = mongoose.model('Customer', customerSchema);