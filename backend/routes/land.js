const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Land = require('../models/Land');
const Request = require('../models/Request');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');
const BlockchainUtils = require('../utils/blockchain');

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only images and PDFs are allowed'));
  }
});

// @route   POST /api/land/register
// @desc    Register new land (Seller only)
// @access  Private (Seller)
router.post('/register', auth, roleAuth('seller'), upload.single('ownershipProof'), async (req, res) => {
  try {
    const { 
      landId, 
      address, 
      city, 
      state, 
      pincode, 
      area, 
      price,
      nominees 
    } = req.body;
    
    // Validate required fields
    if (!landId || !address || !city || !state || !pincode || !area || !price) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }
    
    // Check if land ID already exists
    const existingLand = await Land.findOne({ landId });
    if (existingLand) {
      return res.status(400).json({ message: 'Land ID already exists' });
    }
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload ownership proof' });
    }
    
    // Parse nominees if provided
    let parsedNominees = [];
    if (nominees) {
      parsedNominees = JSON.parse(nominees);
    }
    
    // Create land
    const land = new Land({
      landId,
      location: { address, city, state, pincode },
      area: { value: parseFloat(area), unit: 'sq.ft' },
      owners: [{
        userId: req.user._id,
        name: req.user.name,
        percentage: 100
      }],
      nominees: parsedNominees,
      ownershipProof: req.file.path,
      price: parseFloat(price),
      registeredBy: req.user._id,
      status: 'pending'
    });
    
    await land.save();
    
    // Create request for admin approval
    const request = new Request({
      requestType: 'land-registration',
      landId: land._id,
      seller: req.user._id,
      requestedBy: req.user._id
    });
    
    await request.save();
    
    // Add to blockchain
    await BlockchainUtils.createBlock({
      type: 'land-registration',
      landId: land._id,
      from: req.user._id,
      to: [{ userId: req.user._id, percentage: 100 }],
      details: {
        landId: land.landId,
        location: land.location,
        area: land.area
      }
    });
    
    res.status(201).json({
      message: 'Land registered successfully. Awaiting admin approval.',
      land
    });
    
  } catch (error) {
    console.error('Land registration error:', error);
    res.status(500).json({ message: 'Server error during land registration' });
  }
});

// @route   GET /api/land/my-lands
// @desc    Get lands owned by current user
// @access  Private
router.get('/my-lands', auth, async (req, res) => {
  try {
    const lands = await Land.find({
      'owners.userId': req.user._id
    }).populate('owners.userId', 'name email');
    
    res.json({ lands });
  } catch (error) {
    console.error('Error fetching lands:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/land/available
// @desc    Get all verified lands available for sale
// @access  Private (Buyer)
router.get('/available', auth, roleAuth('buyer'), async (req, res) => {
  try {
    const { city, minPrice, maxPrice, minArea, maxArea } = req.query;
    
    // Build query
    let query = { 
      isVerified: true,
      status: 'on-sale'
    };
    
    if (city) query['location.city'] = new RegExp(city, 'i');
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    if (minArea || maxArea) {
      query['area.value'] = {};
      if (minArea) query['area.value'].$gte = parseFloat(minArea);
      if (maxArea) query['area.value'].$lte = parseFloat(maxArea);
    }
    
    const lands = await Land.find(query)
      .populate('owners.userId', 'name email phone')
      .sort({ createdAt: -1 });
    
    res.json({ lands });
  } catch (error) {
    console.error('Error fetching available lands:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/land/:id
// @desc    Get single land details
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const land = await Land.findById(req.params.id)
      .populate('owners.userId', 'name email phone')
      .populate('registeredBy', 'name email');
    
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }
    
    res.json({ land });
  } catch (error) {
    console.error('Error fetching land:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/land/:id/set-for-sale
// @desc    Set land status to on-sale
// @access  Private (Seller - Owner only)
router.put('/:id/set-for-sale', auth, roleAuth('seller'), async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }
    
    // Check if user is owner
    const isOwner = land.owners.some(owner => owner.userId.toString() === req.user._id.toString());
    if (!isOwner) {
      return res.status(403).json({ message: 'You are not the owner of this land' });
    }
    
    // Check if land is verified
    if (!land.isVerified) {
      return res.status(400).json({ message: 'Land must be verified before setting for sale' });
    }
    
    land.status = 'on-sale';
    await land.save();
    
    res.json({ message: 'Land is now available for sale', land });
  } catch (error) {
    console.error('Error setting land for sale:', error);
    res.status(500).json({ message: 'Server error' });
  }
});
// @route   GET /api/land/all-lands
// @desc    Get all lands (for buyers to browse - includes pending/verified/on-sale)
// @access  Private (Buyer)
router.get('/all-lands', auth, roleAuth('buyer'), async (req, res) => {
  try {
    // Get all lands, buyers can see everything to browse
    const lands = await Land.find()
      .populate('owners.userId', 'name email phone')
      .populate('registeredBy', 'name email')
      .sort({ createdAt: -1 });
    
    console.log(`📊 Sending ${lands.length} total lands to buyer`);
    
    res.json({ lands });
  } catch (error) {
    console.error('Error fetching all lands:', error);
    res.status(500).json({ message: 'Server error' });
  }
});// @route   GET /api/land/available
// @desc    Get all verified lands available for sale
// @access  Private (Buyer)
router.get('/available', auth, roleAuth('buyer'), async (req, res) => {
  try {
    const lands = await Land.find({ 
      isVerified: true,
      status: 'on-sale'
    })
    .populate('owners.userId', 'name email phone')
    .sort({ createdAt: -1 });
    
    res.json({ lands });
  } catch (error) {
    console.error('Error fetching available lands:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/land/:id/add-nominees
// @desc    Add or update nominees for inheritance
// @access  Private (Owner only)
router.put('/:id/add-nominees', auth, async (req, res) => {
  try {
    const { nominees } = req.body;
    
    const land = await Land.findById(req.params.id);
    
    if (!land) {
      return res.status(404).json({ message: 'Land not found' });
    }
    
    // Check if user is owner
    const isOwner = land.owners.some(owner => owner.userId.toString() === req.user._id.toString());
    if (!isOwner) {
      return res.status(403).json({ message: 'You are not the owner of this land' });
    }
    
    // Validate total percentage
    const totalPercentage = nominees.reduce((sum, nom) => sum + nom.percentage, 0);
    if (totalPercentage !== 100) {
      return res.status(400).json({ message: 'Total nominee percentage must equal 100%' });
    }
    
    land.nominees = nominees;
    await land.save();
    
    res.json({ message: 'Nominees updated successfully', land });
  } catch (error) {
    console.error('Error adding nominees:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;