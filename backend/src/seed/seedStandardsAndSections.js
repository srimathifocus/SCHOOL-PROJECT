import dotenv from 'dotenv';
import '../config/db.js';
import Standard from '../models/Standard.js';
import Section from '../models/Section.js';
import FeeStructure from '../models/FeeStructure.js';
import BusRoute from '../models/BusRoute.js';

dotenv.config();

const standardsData = [
  // Pre-primary
  { name: 'LKG' },
  { name: 'UKG' },
  // Primary (Roman numerals)
  { name: 'I' },
  { name: 'II' },
  { name: 'III' },
  { name: 'IV' },
  { name: 'V' },
  // Secondary (Roman numerals)
  { name: 'VI' },
  { name: 'VII' },
  { name: 'VIII' },
  { name: 'IX' },
  { name: 'X' },
  { name: 'XI' },
  { name: 'XII' }
];

const defaultSections = ['A', 'B'];

const defaultFeeStructures = {
  'LKG': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 8000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 3000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 2000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 1500, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1000, optional: true }
    ]
  },
  'UKG': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 9000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 3500, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 2500, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 1500, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1000, optional: true }
    ]
  },
  'I': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 10000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 4000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 3000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2000, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1200, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 500, optional: false }
    ]
  },
  'II': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 10500, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 4200, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 3200, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2000, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1200, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 500, optional: false }
    ]
  },
  'III': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 11000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 4500, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 3500, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2200, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1200, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 600, optional: false }
    ]
  },
  'IV': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 11500, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 4800, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 3800, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2400, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1400, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 600, optional: false }
    ]
  },
  'V': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 12000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 5000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 4000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2500, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1400, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 700, optional: false }
    ]
  },
  'VI': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 13000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 5500, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 4500, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2700, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1500, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 800, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 1000, optional: false }
    ]
  },
  'VII': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 13500, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 5800, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 4800, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 2800, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1500, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 800, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 1200, optional: false }
    ]
  },
  'VIII': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 14000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 6000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 5000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 3000, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1600, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 900, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 1400, optional: false }
    ]
  },
  'IX': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 15000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 6500, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 5500, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 3200, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1600, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 1000, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 1500, optional: false },
      { key: 'sports', name: 'Sports Fee', amount: 800, optional: true }
    ]
  },
  'X': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 16000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 7000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 6000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 3500, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 1800, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 1200, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 1800, optional: false },
      { key: 'sports', name: 'Sports Fee', amount: 1000, optional: true }
    ]
  },
  'XI': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 18000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 8000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 7000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 4000, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 2000, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 1500, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 2000, optional: false },
      { key: 'sports', name: 'Sports Fee', amount: 1200, optional: true },
      { key: 'library', name: 'Library Fee', amount: 800, optional: false }
    ]
  },
  'XII': {
    fees: [
      { key: 'tuition', name: 'Tuition Fee', amount: 20000, optional: false },
      { key: 'books', name: 'Books & Stationery', amount: 9000, optional: false },
      { key: 'academic', name: 'Academic Fee', amount: 8000, optional: false },
      { key: 'activity', name: 'Activity Fee', amount: 4500, optional: false },
      { key: 'uniform', name: 'Uniform', amount: 2000, optional: true },
      { key: 'exam', name: 'Examination Fee', amount: 2000, optional: false },
      { key: 'lab', name: 'Laboratory Fee', amount: 2500, optional: false },
      { key: 'sports', name: 'Sports Fee', amount: 1500, optional: true },
      { key: 'library', name: 'Library Fee', amount: 1000, optional: false }
    ]
  }
};

// Sample bus routes with fees
const busRoutes = [
  { name: 'Route 1 - Main Road', code: 'RT001', description: 'Main Road to School via Market', busFee: 1800 },
  { name: 'Route 2 - Temple Street', code: 'RT002', description: 'Temple Street to School via Park', busFee: 2000 },
  { name: 'Route 3 - Station Road', code: 'RT003', description: 'Railway Station to School via Hospital', busFee: 2200 },
  { name: 'Route 4 - Mall Area', code: 'RT004', description: 'Shopping Mall to School via Bridge', busFee: 2500 },
  { name: 'Route 5 - Residential', code: 'RT005', description: 'Residential Area to School via Library', busFee: 1600 }
];

const run = async () => {
  try {
    console.log('🚀 Starting seed process...');
    
    // 1. Create Standards
    console.log('📚 Creating Standards...');
    const createdStandards = {};
    
    for (const standardData of standardsData) {
      let standard = await Standard.findOne({ name: standardData.name });
      if (!standard) {
        standard = await Standard.create(standardData);
        console.log(`✅ Created standard: ${standard.name}`);
      } else {
        console.log(`⚠️ Standard already exists: ${standard.name}`);
      }
      createdStandards[standard.name] = standard;
    }

    // 2. Create Default Sections for each Standard
    console.log('\n📝 Creating Default Sections...');
    
    for (const [standardName, standard] of Object.entries(createdStandards)) {
      for (const sectionName of defaultSections) {
        const existingSection = await Section.findOne({ 
          name: sectionName, 
          standard: standard._id 
        });
        
        if (!existingSection) {
          const section = await Section.create({
            name: sectionName,
            standard: standard._id
          });
          console.log(`✅ Created section: ${standardName} - ${sectionName}`);
        } else {
          console.log(`⚠️ Section already exists: ${standardName} - ${sectionName}`);
        }
      }
    }

    // 3. Create Fee Structures
    console.log('\n💰 Creating Fee Structures...');
    
    for (const [standardName, feeData] of Object.entries(defaultFeeStructures)) {
      const standard = createdStandards[standardName];
      if (!standard) {
        console.log(`❌ Standard not found: ${standardName}`);
        continue;
      }

      const existingFeeStructure = await FeeStructure.findOne({ 
        standard: standard._id 
      });
      
      const totalFee = feeData.fees.reduce((sum, fee) => sum + fee.amount, 0);
      
      if (!existingFeeStructure) {
        const feeStructure = await FeeStructure.create({
          standard: standard._id,
          fees: feeData.fees,
          totalFee: totalFee
        });
        console.log(`✅ Created fee structure for ${standardName}: ₹${totalFee}`);
      } else {
        // Update existing fee structure
        existingFeeStructure.fees = feeData.fees;
        existingFeeStructure.totalFee = totalFee;
        await existingFeeStructure.save();
        console.log(`⚠️ Updated fee structure for ${standardName}: ₹${totalFee}`);
      }
    }

    // 4. Create Bus Routes
    console.log('\n🚌 Creating Bus Routes...');
    
    for (const routeData of busRoutes) {
      const existingRoute = await BusRoute.findOne({ code: routeData.code });
      
      if (!existingRoute) {
        const route = await BusRoute.create(routeData);
        console.log(`✅ Created bus route: ${route.name} (${route.code})`);
      } else {
        console.log(`⚠️ Bus route already exists: ${routeData.name} (${routeData.code})`);
      }
    }

    console.log('\n🎉 Seed process completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`   • Standards: ${standardsData.length}`);
    console.log(`   • Sections per standard: ${defaultSections.length}`);
    console.log(`   • Fee structures: ${Object.keys(defaultFeeStructures).length}`);
    console.log(`   • Bus routes: ${busRoutes.length}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during seed process:', error);
    process.exit(1);
  }
};

run();