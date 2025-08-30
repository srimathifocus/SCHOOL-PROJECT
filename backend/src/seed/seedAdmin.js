import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import '../config/db.js';
import User from '../models/User.js';

dotenv.config();

const run = async () => {
  const email = 'admin@focus.com';
  const password = 'focus123#';
  const hash = await bcrypt.hash(password, 12);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.passwordHash = hash;
    existing.role = 'admin';
    existing.active = true;
    await existing.save();
    console.log('Admin updated:', email);
  } else {
    await User.create({ email, passwordHash: hash, role: 'admin', active: true });
    console.log('Admin created:', email);
  }
  process.exit(0);
};

run();
