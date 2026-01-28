const mongoose = require('mongoose');

const receiptSchema = new mongoose.Schema({
  filename: String,
  path: String,
  uploadedAt: { type: Date, default: Date.now },
  parsedText: String,
  ecoScore: Number,
  items: [
    {
      name: String,
      price: Number
    }
  ]
});

module.exports = mongoose.model('Receipt', receiptSchema);
