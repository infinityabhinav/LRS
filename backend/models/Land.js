const mongoose = require('mongoose');

const landSchema = new mongoose.Schema({
  landId: {
    type: String,
    required: true,
    unique: true
  },
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true }
  },
  area: {
    value: { type: Number, required: true },
    unit: { type: String, default: 'sq.ft' }
  },
  // Support multiple owners with ownership percentage
  owners: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: String,
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    }
  }],
  // Nominee for inheritance
  nominees: [{
    name: { type: String, required: true },
    relation: { type: String, required: true },
    phone: { type: String, required: true },
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    }
  }],
  ownershipProof: {
    type: String, // File path
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'on-sale', 'sold'],
    default: 'pending'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Land', landSchema);