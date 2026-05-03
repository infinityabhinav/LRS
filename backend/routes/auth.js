const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, address } = req.body;
    
    console.log('\n📝 ===== REGISTRATION ATTEMPT =====');
    console.log('Data received:', { name, email, role, phone });
    
    // Validate input
    if (!name || !email || !password || !phone || !address) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ 
        message: 'Please provide all required fields',
        required: ['name', 'email', 'password', 'phone', 'address']
      });
    }

    if (password.length < 6) {
      console.log('❌ Password too short');
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    
    // Check if user exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log('❌ User already exists:', email);
      return res.status(400).json({ message: 'User already exists with this email' });
    }
    
    console.log('✅ Validation passed, creating user...');
    
    // Create user
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role || 'buyer',
      phone: phone.trim(),
      address: address.trim()
    });
    
    await user.save();
    console.log('✅ User saved to database:', user.email);
    
    // Generate JWT
    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET not found in environment');
      return res.status(500).json({ message: 'Server configuration error' });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    console.log('✅ Registration successful for:', user.email);
    console.log('===== REGISTRATION COMPLETE =====\n');
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('\n❌ ===== REGISTRATION ERROR =====');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('================================\n');
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    
    res.status(500).json({ 
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('\n🔐 ===== LOGIN ATTEMPT =====');
    console.log('Email:', email);
    
    // Validate input
    if (!email || !password) {
      console.log('❌ Missing credentials');
      return res.status(400).json({ message: 'Please provide email and password' });
    }
    
    // Find user
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    
    console.log('✅ User found:', user.email);
    console.log('   Role:', user.role);
    console.log('   Active:', user.isActive);
    
    // Check if user is active
    if (!user.isActive) {
      console.log('❌ Account inactive');
      return res.status(403).json({ message: 'Account is inactive' });
    }
    
    // Check password
    console.log('🔑 Comparing passwords...');
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      console.log('❌ Password mismatch');
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    
    console.log('✅ Password matched');
    
    // Check JWT_SECRET
    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET not configured');
      return res.status(500).json({ message: 'Server configuration error' });
    }
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    console.log('✅ Token generated');
    console.log('✅ Login successful for:', user.email);
    console.log('===== LOGIN COMPLETE =====\n');
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('\n❌ ===== LOGIN ERROR =====');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('========================\n');
    
    res.status(500).json({ 
      message: 'Server error during login',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    console.log('👤 Fetching user data for:', req.user?._id);
    
    if (!req.user) {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        phone: req.user.phone,
        address: req.user.address
      }
    });
  } catch (error) {
    console.error('❌ Error fetching user:', error);
    res.status(500).json({ 
      message: 'Server error fetching user data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;