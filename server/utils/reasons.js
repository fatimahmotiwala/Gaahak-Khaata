const mongoose = require('mongoose');

// Notes that are not real reasons. "Previous balance" is what the add-customer form saves
// as a starting balance (in each language); it is not something the customer bought.
const NOT_REASONS = ['', 'Previous balance', 'پچھلا بقایا', 'Pichla baqaya'];

// The aggregation behind GET /api/entries/reasons: this shop's most used credit reasons, most used first.
// Kept in its own file so it can be tested without a database.
function reasonsPipeline(shopId, limit = 10) {
  return [
    { $match: {
        // Aggregation does not convert the shop id string for you, so do it here.
        shop: new mongoose.Types.ObjectId(shopId),   // only THIS shop
        type: 'credit',                              // payments have no reasons
        voided: false,                               // a voided entry was a mistake
        note: { $nin: NOT_REASONS }
    } },
    { $sort: { createdAt: -1 } },                    // newest first, so $first below is the latest spelling
    { $group: {
        _id: { $toLower: '$note' },                  // "Sabzi" and "sabzi" are the same reason
        note: { $first: '$note' },                   // show it the way it was last written
        count: { $sum: 1 },
        last: { $max: '$createdAt' }
    } },
    { $sort: { count: -1, last: -1 } },              // most used first; a tie goes to the more recent
    { $limit: limit }
  ];
}

module.exports = { reasonsPipeline, NOT_REASONS };