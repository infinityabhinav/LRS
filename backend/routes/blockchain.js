const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');
const BlockchainUtils = require('../utils/blockchain');

// @route   GET /api/blockchain/chain
// @desc    Get entire blockchain
// @access  Private
router.get('/chain', auth, async (req, res) => {
  try {
    const chain = await Transaction.find()
      .sort({ blockIndex: 1 })
      .populate('transactionData.from', 'name email')
      .populate('transactionData.to.userId', 'name email')
      .populate('transactionData.landId');
    
    res.json({ 
      chain,
      length: chain.length 
    });
  } catch (error) {
    console.error('Error fetching blockchain:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/blockchain/validate
// @desc    Validate blockchain integrity
// @access  Private
router.get('/validate', auth, async (req, res) => {
  try {
    const result = await BlockchainUtils.validateChain();
    res.json(result);
  } catch (error) {
    console.error('Error validating blockchain:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/blockchain/land/:landId
// @desc    Get transaction history for specific land
// @access  Private
router.get('/land/:landId', auth, async (req, res) => {
  try {
    const history = await BlockchainUtils.getLandHistory(req.params.landId);
    res.json({ 
      history,
      count: history.length 
    });
  } catch (error) {
    console.error('Error fetching land history:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;