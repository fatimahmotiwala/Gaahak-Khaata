const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true, index: true },
  name:  { type: String, required: true, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Shop', shopSchema);
