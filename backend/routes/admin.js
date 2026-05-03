const express = require('express');
const router = express.Router();
const Request = require('../models/Request');
const Land = require('../models/Land');
const User = require('../models/User');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');
const BlockchainUtils = require('../utils/blockchain');

// @route   GET /api/admin/requests
// @desc    Get all pending requests
// @access  Private (Admin)
router.get('/requests', auth, roleAuth('admin'), async (req, res) => {
  try {
    const { status, type } = req.query;
    
    let query = {};
    if (status) query.status = status;
    if (type) query.requestType = type;
    
    const requests = await Request.find(query)
      .populate('landId')
      .populate('requestedBy', 'name email phone')
      .populate('seller', 'name email phone')
      .populate('buyers.userId', 'name email phone')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.json({ requests });
  } catch (error) {
    console.error('Error fetching admin requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/approve-land/:requestId
// @desc    Approve land registration
// @access  Private (Admin)
router.put('/approve-land/:requestId', auth, roleAuth('admin'), async (req, res) => {
  try {
    const { comments } = req.body;
    
    const request = await Request.findById(req.params.requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    if (request.requestType !== 'land-registration') {
      return res.status(400).json({ message: 'Invalid request type' });
    }
    
    // Update land status
    const land = await Land.findById(request.landId);
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }
    
    land.isVerified = true;
    land.status = 'verified';
    await land.save();
    
    // Update request
    request.status = 'approved';
    request.approvedBy = req.user._id;
    request.comments = comments;
    await request.save();
    
    res.json({ 
      message: 'Land registration approved successfully',
      request,
      land 
    });
    
  } catch (error) {
    console.error('Error approving land:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/approve-purchase/:requestId
// @desc    Approve land purchase and transfer ownership
// @access  Private (Admin)
router.put('/approve-purchase/:requestId', auth, roleAuth('admin'), async (req, res) => {
  try {
    const { comments } = req.body;
    
    const request = await Request.findById(req.params.requestId)
      .populate('landId')
      .populate('seller');
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    if (request.requestType !== 'land-purchase') {
      return res.status(400).json({ message: 'Invalid request type' });
    }
    
    const land = await Land.findById(request.landId);
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }
    
    // Store old owners for blockchain
    const oldOwners = land.owners;
    
    // Update land ownership
    land.owners = request.buyers.map(buyer => ({
      userId: buyer.userId,
      name: buyer.name,
      percentage: buyer.percentage
    }));
    
    land.status = 'sold';
    await land.save();
    
    // Update request
    request.status = 'approved';
    request.approvedBy = req.user._id;
    request.comments = comments;
    await request.save();
    
    // Add to blockchain
    await BlockchainUtils.createBlock({
      type: 'land-transfer',
      landId: land._id,
      from: oldOwners[0].userId,
      to: request.buyers.map(b => ({ userId: b.userId, percentage: b.percentage })),
      details: {
        landId: land.landId,
        transferDate: new Date(),
        approvedBy: req.user._id
      }
    });
    
    res.json({ 
      message: 'Land purchase approved and ownership transferred successfully',
      request,
      land 
    });
    
  } catch (error) {
    console.error('Error approving purchase:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/reject-request/:requestId
// @desc    Reject any request
// @access  Private (Admin)
router.put('/reject-request/:requestId', auth, roleAuth('admin'), async (req, res) => {
  try {
    const { comments } = req.body;
    
    const request = await Request.findById(req.params.requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    request.status = 'rejected';
    request.approvedBy = req.user._id;
    request.comments = comments || 'Request rejected by admin';
    await request.save();
    
    // If land registration is rejected, update land status
    if (request.requestType === 'land-registration') {
      const land = await Land.findById(request.landId);
      if (land) {
        land.status = 'rejected';
        await land.save();
      }
    }
    
    res.json({ 
      message: 'Request rejected successfully',
      request 
    });
    
  } catch (error) {
    console.error('Error rejecting request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/mark-inactive/:userId
// @desc    Mark user as inactive (for inheritance)
// @access  Private (Admin)
router.put('/mark-inactive/:userId', auth, roleAuth('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    user.isActive = false;
    await user.save();
    
    // Find all lands owned by this user
    const lands = await Land.find({ 'owners.userId': user._id });
    
    // Process inheritance for each land
    for (let land of lands) {
      if (land.nominees && land.nominees.length > 0) {
        // Get owner's percentage
        const ownerData = land.owners.find(o => o.userId.toString() === user._id.toString());
        const ownerPercentage = ownerData ? ownerData.percentage : 100;
        
        // Remove inactive owner
        land.owners = land.owners.filter(o => o.userId.toString() !== user._id.toString());
        
        // Distribute to nominees
        for (let nominee of land.nominees) {
          const inheritedPercentage = (ownerPercentage * nominee.percentage) / 100;
          
          // For simplicity, we'll add nominees as text in details
          // In real scenario, you'd create User accounts for nominees
          land.owners.push({
            userId: user._id, // Placeholder - should be nominee's userId
            name: nominee.name,
            percentage: inheritedPercentage
          });
        }
        
        await land.save();
        
        // Add to blockchain
        await BlockchainUtils.createBlock({
          type: 'inheritance',
          landId: land._id,
          from: user._id,
          to: land.nominees.map(n => ({ 
            userId: user._id, 
            percentage: (ownerPercentage * n.percentage) / 100 
          })),
          details: {
            landId: land.landId,
            inheritanceDate: new Date(),
            reason: 'Owner marked inactive',
            nominees: land.nominees
          }
        });
      }
    }
    
    res.json({ 
      message: 'User marked as inactive and inheritance processed',
      user,
      landsProcessed: lands.length
    });
    
  } catch (error) {
    console.error('Error marking user inactive:', error);
    res.status(500).json({ message: 'Server error' });
  }
});
// Add these routes to your existing admin.js file

// @route   GET /api/admin/pending-lands
// @desc    Get all lands pending verification
// @access  Private (Admin)
router.get('/pending-lands', auth, roleAuth('admin'), async (req, res) => {
  try {
    const lands = await Land.find({ 
      isVerified: false,
      status: 'pending'
    })
    .populate('owners.userId', 'name email phone')
    .populate('registeredBy', 'name email phone')
    .sort({ createdAt: -1 });
    
    res.json({ lands });
  } catch (error) {
    console.error('Error fetching pending lands:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/verify-land/:landId
// @desc    Verify land directly (without request)
// @access  Private (Admin)
router.put('/verify-land/:landId', auth, roleAuth('admin'), async (req, res) => {
  try {
    const land = await Land.findById(req.params.landId);
    
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }

    land.isVerified = true;
    land.status = 'verified';
    await land.save();

    // Also update related request if exists
    await Request.updateMany(
      { 
        landId: land._id, 
        requestType: 'land-registration',
        status: 'pending'
      },
      { 
        status: 'approved',
        approvedBy: req.user._id
      }
    );

    res.json({ 
      message: 'Land verified successfully',
      land 
    });
  } catch (error) {
    console.error('Error verifying land:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/reject-land/:landId
// @desc    Reject land directly
// @access  Private (Admin)
router.put('/reject-land/:landId', auth, roleAuth('admin'), async (req, res) => {
  try {
    const { comments } = req.body;
    const land = await Land.findById(req.params.landId);
    
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }

    land.status = 'rejected';
    await land.save();

    // Also update related request if exists
    await Request.updateMany(
      { 
        landId: land._id, 
        requestType: 'land-registration',
        status: 'pending'
      },
      { 
        status: 'rejected',
        approvedBy: req.user._id,
        comments: comments || 'Land verification rejected by admin'
      }
    );

    res.json({ 
      message: 'Land rejected successfully',
      land 
    });
  } catch (error) {
    console.error('Error rejecting land:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/admin/stats
// @desc    Get system statistics
// @access  Private (Admin)
router.get('/stats', auth, roleAuth('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalLands = await Land.countDocuments();
    const verifiedLands = await Land.countDocuments({ isVerified: true });
    const pendingRequests = await Request.countDocuments({ status: 'pending' });
    
    const stats = {
      totalUsers,
      totalLands,
      verifiedLands,
      pendingLands: totalLands - verifiedLands,
      pendingRequests
    };
    
    res.json({ stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;