import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI not found in environment variables');
  }
  
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB');
}

async function debugToken(tokenString) {
  console.log('🔍 Debugging token:', tokenString.substring(0, 50) + '...\n');
  
  try {
    // 1. Decode token without verification (to see payload)
    const decodedUnverified = jwt.decode(tokenString);
    console.log('📋 Token payload (unverified):', decodedUnverified);
    
    // 2. Verify token with secret
    const payload = jwt.verify(tokenString, process.env.JWT_SECRET);
    console.log('✅ Token verification: SUCCESS');
    console.log('📋 Verified payload:', payload);
    
    // 3. Check if user exists in database
    console.log('\n🔍 Checking user in database...');
    const user = await User.findById(payload.sub).lean();
    
    if (!user) {
      console.log('❌ User NOT FOUND in database for ID:', payload.sub);
      console.log('🔍 Let\'s check what users exist:');
      const allUsers = await User.find({}, { email: 1, role: 1, active: 1 }).lean();
      console.log('📋 All users in database:', allUsers);
      return;
    }
    
    console.log('✅ User found:', {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt
    });
    
    // 4. Check if user is active
    if (!user.active) {
      console.log('❌ User is INACTIVE');
      return;
    }
    
    console.log('✅ User is active');
    console.log('✅ Authentication should work!');
    
  } catch (error) {
    console.log('❌ Token verification failed:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      console.log('🔍 Token format or signature issue');
    } else if (error.name === 'TokenExpiredError') {
      console.log('🔍 Token has expired');
      console.log('Expired at:', new Date(error.expiredAt));
    }
  }
}

async function debugAuthFlow() {
  console.log('🚀 Starting Authentication Debug\n');
  
  try {
    await connectDB();
    
    // Check if we have a sample token from args or create one
    const args = process.argv.slice(2);
    if (args.length === 0) {
      console.log('❌ Please provide a token to debug');
      console.log('Usage: node src/debug/auth-debug.js "your-jwt-token-here"');
      
      // Let's check admin user and create a test token
      console.log('\n🔍 Creating test token for debugging...');
      const adminUser = await User.findOne({ role: 'admin' }).lean();
      
      if (!adminUser) {
        console.log('❌ No admin user found. Please run: npm run seed:admin');
        process.exit(1);
      }
      
      console.log('✅ Found admin user:', adminUser.email);
      const testToken = jwt.sign(
        { sub: adminUser._id.toString(), role: adminUser.role }, 
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '2d' }
      );
      
      console.log('🔑 Test token created:', testToken.substring(0, 50) + '...');
      console.log('\n📋 Use this token to test API calls:');
      console.log('Authorization: Bearer', testToken);
      
      await debugToken(testToken);
    } else {
      const token = args[0];
      await debugToken(token);
    }
    
  } catch (error) {
    console.log('❌ Debug failed:', error.message);
    console.log(error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔚 Debug complete');
  }
}

debugAuthFlow().catch(console.error);