const express = require('express');
const router = express.Router();
const Request = require('../models/Request');
const Land = require('../models/Land');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

// @route   POST /api/request/buy
// @desc    Create buy request (supports co-ownership)
// @access  Private (Buyer)
router.post('/buy', auth, roleAuth('buyer'), async (req, res) => {
  try {
    const { landId, buyers } = req.body;
    
    // Validate land
    const land = await Land.findById(landId);
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }
    
    if (land.status !== 'on-sale') {
      return res.status(400).json({ message: 'Land is not available for sale' });
    }
    
    // Validate buyers array
    if (!buyers || !Array.isArray(buyers) || buyers.length === 0) {
      return res.status(400).json({ message: 'Please provide buyer information' });
    }
    
    // Validate total percentage
    const totalPercentage = buyers.reduce((sum, buyer) => sum + buyer.percentage, 0);
    if (totalPercentage !== 100) {
      return res.status(400).json({ message: 'Total ownership percentage must equal 100%' });
    }
    
    // Check if requesting user is in buyers list
    const isRequestorIncluded = buyers.some(buyer => buyer.userId === req.user._id.toString());
    if (!isRequestorIncluded) {
      return res.status(400).json({ message: 'Requesting user must be included in buyers list' });
    }
    
    // Create purchase request
    const request = new Request({
      requestType: 'land-purchase',
      landId: land._id,
      buyers: buyers,
      seller: land.owners[0].userId, // Primary owner
      requestedBy: req.user._id
    });
    
    await request.save();
    
    res.status(201).json({
      message: 'Purchase request submitted successfully. Awaiting admin approval.',
      request
    });
    
  } catch (error) {
    console.error('Buy request error:', error);
    res.status(500).json({ message: 'Server error during buy request' });
  }
});

// @route   GET /api/request/my-requests
// @desc    Get all requests made by current user
// @access  Private
router.get('/my-requests', auth, async (req, res) => {
  try {
    const requests = await Request.find({ requestedBy: req.user._id })
      .populate('landId')
      .populate('seller', 'name email')
      .populate('buyers.userId', 'name email')
      .sort({ createdAt: -1 });
    
    res.json({ requests });
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/request/seller-requests
// @desc    Get all requests for seller's lands
// @access  Private (Seller)
router.get('/seller-requests', auth, roleAuth('seller'), async (req, res) => {
  try {
    const requests = await Request.find({ seller: req.user._id })
      .populate('landId')
      .populate('buyers.userId', 'name email phone')
      .populate('requestedBy', 'name email phone')
      .sort({ createdAt: -1 });
    
    res.json({ requests });
  } catch (error) {
    console.error('Error fetching seller requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;