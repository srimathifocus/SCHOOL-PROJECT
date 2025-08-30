import dotenv from 'dotenv';
import '../config/db.js';
import Staff from '../models/Staff.js';

dotenv.config();

const createAdmin = async () => {
  try {
    console.log('👤 Checking for admin user...');

    const existingAdmin = await Staff.findOne({ role: 'admin' });
    
    if (existingAdmin) {
      console.log('✅ Admin user already exists:', existingAdmin.email);
    } else {
      const admin = await Staff.create({
        name: 'Admin User',
        email: 'admin@school.com',
        password: 'admin123',
        role: 'admin',
        active: true
      });
      console.log('✅ Created admin user:', admin.email);
    }

    console.log('\n📋 Login Credentials:');
    console.log('Email: admin@school.com');
    console.log('Password: admin123');
    
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
  } finally {
    process.exit(0);
  }
};

createAdmin();