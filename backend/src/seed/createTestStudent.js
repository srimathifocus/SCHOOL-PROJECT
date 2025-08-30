import dotenv from 'dotenv';
import '../config/db.js';
import Student from '../models/Student.js';
import Standard from '../models/Standard.js';
import Section from '../models/Section.js';
import FeeStructure from '../models/FeeStructure.js';

dotenv.config();

const createTestStudent = async () => {
  try {
    console.log('🧑‍🎓 Creating test student...');

    // Find a standard and section
    const standard = await Standard.findOne({ name: 'V' });
    const section = await Section.findOne({ standard: standard._id });
    
    if (!standard || !section) {
      console.log('❌ Standard or section not found');
      return;
    }

    console.log(`📚 Using Standard: ${standard.name}, Section: ${section.name}`);

    // Get fee structure for the standard
    const feeStructure = await FeeStructure.findOne({ standard: standard._id });
    
    let feeComponents = [];
    if (feeStructure) {
      feeComponents = feeStructure.fees.map(fee => ({
        key: fee.key,
        enabled: !fee.optional,
        customAmount: fee.amount
      }));
      console.log('💰 Fee structure found with components:', feeComponents.map(fc => fc.key));
    }

    // Create test student with section
    const studentData = {
      admissionNo: '2024001',
      rollNo: 'V001',
      name: 'John Doe',
      fatherName: 'Robert Doe',
      gender: 'M',
      address: '123 Main Street, Test City',
      standard: standard._id,
      section: section._id,
      feeComponents: feeComponents,
      active: true
    };

    const existingStudent = await Student.findOne({ admissionNo: studentData.admissionNo });
    if (existingStudent) {
      console.log('⚠️ Student with admission number 2024001 already exists');
      await Student.findByIdAndUpdate(existingStudent._id, studentData);
      console.log('✅ Updated existing student');
    } else {
      const student = await Student.create(studentData);
      console.log('✅ Created new student:', student.name, '(', student.admissionNo, ')');
    }

    // Create another student with bus
    const student2Data = {
      admissionNo: '2024002',
      rollNo: 'V002',
      name: 'Jane Smith',
      fatherName: 'Michael Smith',
      gender: 'F',
      address: '456 Oak Avenue, Test City',
      standard: standard._id,
      section: section._id,
      feeComponents: [...feeComponents, {
        key: 'bus',
        enabled: true,
        customAmount: 2000
      }],
      active: true
    };

    const existingStudent2 = await Student.findOne({ admissionNo: student2Data.admissionNo });
    if (existingStudent2) {
      console.log('⚠️ Student with admission number 2024002 already exists');
      await Student.findByIdAndUpdate(existingStudent2._id, student2Data);
      console.log('✅ Updated existing student');
    } else {
      const student2 = await Student.create(student2Data);
      console.log('✅ Created new student with bus:', student2.name, '(', student2.admissionNo, ')');
    }

    // Create a third student without section (to test onboarding flow)
    const student3Data = {
      admissionNo: '2024003',
      name: 'Alice Johnson',
      fatherName: 'David Johnson',
      gender: 'F',
      address: '789 Pine Road, Test City',
      standard: standard._id,
      // No section and no rollNo - simulating onboarding
      feeComponents: feeComponents,
      active: true
    };

    const existingStudent3 = await Student.findOne({ admissionNo: student3Data.admissionNo });
    if (existingStudent3) {
      console.log('⚠️ Student with admission number 2024003 already exists');
      await Student.findByIdAndUpdate(existingStudent3._id, student3Data);
      console.log('✅ Updated existing student (without section)');
    } else {
      const student3 = await Student.create(student3Data);
      console.log('✅ Created new student without section:', student3.name, '(', student3.admissionNo, ')');
    }

    console.log('\n🎉 Test students created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating test student:', error.message);
  } finally {
    process.exit(0);
  }
};

createTestStudent();