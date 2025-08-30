import mongoose from 'mongoose';
import Standard from './backend/src/models/Standard.js';
import Section from './backend/src/models/Section.js';
import { config } from 'dotenv';

// Load environment variables
config({ path: './backend/.env' });

async function createVStandard() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Create "V" standard (5th standard)
    let standard = await Standard.findOne({ name: 'V' });
    if (!standard) {
      standard = await Standard.create({ name: 'V' });
      console.log('Created standard "V"');
    } else {
      console.log('Standard "V" already exists');
    }
    
    // Create section "A" for standard V
    let section = await Section.findOne({ name: 'A', standard: standard._id });
    if (!section) {
      section = await Section.create({ 
        name: 'A', 
        standard: standard._id 
      });
      console.log('Created section "A" for standard "V"');
    } else {
      console.log('Section "A" already exists for standard "V"');
    }
    
    console.log('Setup complete!');
    
    // List all standards and sections
    const allStandards = await Standard.find();
    console.log('\nAvailable standards:', allStandards.map(s => s.name));
    
    const allSections = await Section.find().populate('standard', 'name');
    console.log('Available sections:', allSections.map(s => `${s.standard.name} - ${s.name}`));
    
    await mongoose.disconnect();
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createVStandard();