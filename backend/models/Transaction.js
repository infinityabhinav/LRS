const mongoose = require('mongoose');

// Blockchain-like transaction schema
const transactionSchema = new mongoose.Schema({
  blockIndex: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  transactionData: {
    type: {
      type: String,
      enum: ['land-registration', 'land-transfer', 'ownership-change', 'inheritance'],
      required: true
    },
    landId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Land'
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    to: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      percentage: Number
    }],
    details: mongoose.Schema.Types.Mixed
  },
  previousHash: {
    type: String,
    required: true
  },
  currentHash: {
    type: String,
    required: true
  },
  nonce: {
    type: Number,
    default: 0
  }
});

module.exports = mongoose.model('Transaction', transactionSchema);