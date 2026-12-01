const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema({
  shop:     { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  type:     { type: String, enum: ['credit', 'payment'], required: true },
  // WHOLE PAISA (Rs 450.25 is stored as 45025). The API converts to and from rupees.paisa.
  amount:   { type: Number, required: true, min: 1,
              validate: { validator: Number.isInteger, message: 'Amount must be a whole number' } },
  date:     { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
  note:     { type: String, trim: true, default: '' },
  voided:     { type: Boolean, default: false },
  voidReason: { type: String, trim: true, default: '' },
  voidedAt:   { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Entry', entrySchema);
