const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    console.log('📡 Attempting MongoDB connection...');
    console.log('URI:', process.env.MONGODB_URI);
    
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    
    console.log('✅ MongoDB Connected Successfully');
    console.log('📍 Host:', conn.connection.host);
    console.log('🗄️  Database:', conn.connection.name);
    
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    console.error('Full Error:', error);
    process.exit(1);
  }
};

module.exports = connectDB;