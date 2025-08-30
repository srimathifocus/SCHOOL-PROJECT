import Student from '../models/Student.js';
import Standard from '../models/Standard.js';
import Section from '../models/Section.js';
import FeeStructure from '../models/FeeStructure.js';
import BusRoute from '../models/BusRoute.js';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import ExcelJS from 'exceljs';

// Create a new student with simplified fields
export const createStudent = async (req, res) => {
  try {
    const { name, admissionNo, standard, section } = req.body;
    
    console.log('Received student data:', { name, admissionNo, standard, section });
    
    // Validate required fields
    if (!name || !standard || !section) {
      return res.status(400).json({ 
        message: 'Missing required fields: name, standard, and section are required',
        details: { name: !!name, standard: !!standard, section: !!section }
      });
    }
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(standard)) {
      return res.status(400).json({ 
        message: 'Invalid standard ID format',
        details: { standard, isValid: false }
      });
    }
    
    if (!mongoose.Types.ObjectId.isValid(section)) {
      return res.status(400).json({ 
        message: 'Invalid section ID format',
        details: { section, isValid: false }
      });
    }
    
    // Check if standard and section exist
    const standardDoc = await Standard.findById(standard);
    if (!standardDoc) {
      return res.status(400).json({ 
        message: 'Standard not found',
        details: { standardId: standard }
      });
    }
    
    const sectionDoc = await Section.findById(section);
    if (!sectionDoc) {
      return res.status(400).json({ 
        message: 'Section not found',
        details: { sectionId: section }
      });
    }
    
    // Verify that section belongs to the selected standard
    if (sectionDoc.standard && sectionDoc.standard.toString() !== standard) {
      return res.status(400).json({ 
        message: 'Selected section does not belong to the selected standard',
        details: { 
          selectedStandard: standard,
          sectionStandard: sectionDoc.standard,
          sectionName: sectionDoc.name,
          standardName: standardDoc.name
        }
      });
    }
    
    // Check if admission number already exists (if provided and not empty)
    if (admissionNo && admissionNo.trim() !== '') {
      const existingStudent = await Student.findOne({ admissionNo: admissionNo.trim() });
      if (existingStudent) {
        return res.status(400).json({ 
          message: 'Admission number already exists',
          details: { admissionNo: admissionNo.trim() }
        });
      }
    }
    
    // Get fee structure for the standard to set up default fee components
    const feeStructure = await FeeStructure.findOne({ standard });
    let feeComponents = [];
    
    if (feeStructure) {
      feeComponents = feeStructure.fees.map(fee => ({
        key: fee.key,
        enabled: !fee.optional, // Enable non-optional fees by default
        customAmount: fee.amount // Use default amount
      }));
    }
    
    const studentData = {
      name,
      standard,
      section,
      feeComponents,
      active: true
    };

    // Add admission number if provided (otherwise will be auto-generated)
    if (admissionNo) {
      studentData.admissionNo = admissionNo;
    }
    
    const student = await Student.create(studentData);
    
    // Populate for immediate UI display
    await student.populate('standard', 'name');
    await student.populate('section', 'name');
    
    res.status(201).json(student);
  } catch (error) {
    console.error('Error creating student:', error);
    
    // Handle specific MongoDB errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ 
        message: `${field === 'admissionNo' ? 'Admission number' : field} already exists` 
      });
    }
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: `Validation failed: ${errors.join(', ')}` });
    }
    
    res.status(500).json({ message: error.message });
  }
};

// Update student
export const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    // If updating admission number, check for duplicates
    if (updateData.admissionNo) {
      const existingStudent = await Student.findOne({ 
        admissionNo: updateData.admissionNo, 
        _id: { $ne: id } 
      });
      if (existingStudent) {
        return res.status(400).json({ message: 'Admission number already exists' });
      }
    }
    
    // If updating standard, update fee components
    if (updateData.standard) {
      const feeStructure = await FeeStructure.findOne({ standard: updateData.standard });
      if (feeStructure) {
        updateData.feeComponents = feeStructure.fees.map(fee => ({
          key: fee.key,
          enabled: !fee.optional,
          customAmount: fee.amount
        }));
      }
    }
    
    // If updating bus route, update bus fee component
    if (updateData.busRoute) {
      const student = await Student.findById(id);
      if (student) {
        const busRouteData = await BusRoute.findById(updateData.busRoute);
        const busFeeAmount = busRouteData ? busRouteData.busFee : 2000;
        
        // Update or add bus fee component
        const busFeeIndex = student.feeComponents.findIndex(fc => fc.key === 'bus');
        if (busFeeIndex >= 0) {
          student.feeComponents[busFeeIndex].customAmount = busFeeAmount;
        } else {
          student.feeComponents.push({
            key: 'bus',
            enabled: true,
            customAmount: busFeeAmount
          });
        }
        updateData.feeComponents = student.feeComponents;
      }
    }
    
    const updatedStudent = await Student.findByIdAndUpdate(id, updateData, { new: true })
      .populate('standard', 'name')
      .populate('section', 'name')
      .populate('busRoute', 'name code busFee');
      
    if (!updatedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    res.json(updatedStudent);
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({ message: error.message });
  }
};

// Delete student
export const deleteStudent = async (req, res) => {
  try {
    const deletedStudent = await Student.findByIdAndDelete(req.params.id);
    if (!deletedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ message: error.message });
  }
};

// List students with pagination and filters
export const listStudents = async (req, res) => {
  try {
    const { standard, section, active, search, page = 1, limit = 50 } = req.query;
    
    const query = {};
    if (standard) query.standard = standard;
    if (section) query.section = section;
    if (active !== undefined) query.active = active === 'true';
    
    // Add search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { admissionNo: { $regex: search, $options: 'i' } }
      ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const students = await Student.find(query)
      .populate('standard', 'name')
      .populate('section', 'name')
      .populate('busRoute', 'name code')
      .sort({ admissionNo: 1, name: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Student.countDocuments(query);
    
    res.json({
      students,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error listing students:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get student by ID
export const getStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('standard', 'name')
      .populate('section', 'name')
      .populate('busRoute', 'name code busFee');
      
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    res.json(student);
  } catch (error) {
    console.error('Error getting student:', error);
    res.status(500).json({ message: error.message });
  }
};

// Search students by admission number
export const searchByAdmissionNo = async (req, res) => {
  try {
    const { admissionNo } = req.params;
    
    const student = await Student.findOne({ admissionNo })
      .populate('standard', 'name')
      .populate('section', 'name')
      .populate('busRoute', 'name code');
      
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    res.json(student);
  } catch (error) {
    console.error('Error searching student:', error);
    res.status(500).json({ message: error.message });
  }
};

// Export students to Excel
export const exportStudents = async (req, res) => {
  try {
    const { template, standard } = req.query;
    
    // Handle template download
    if (template === 'true') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Student Import Template');
      
      // Add headers for simplified format
      worksheet.addRow([
        'Admission Number', 'Student Name', 'Standard', 'Section'
      ]);
      
      // Add sample data
      worksheet.addRow([
        'ADM001', 'John Doe', 'I', 'A'
      ]);
      worksheet.addRow([
        'ADM002', 'Jane Smith', 'II', 'B'
      ]);
      worksheet.addRow([
        'ADM003', 'Mike Johnson', 'LKG', 'A'
      ]);
      
      // Style the header row
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };
      
      // Auto-fit columns
      worksheet.columns.forEach(column => {
        column.width = 20;
      });
      
      // Add instructions
      worksheet.addRow([]);
      worksheet.addRow(['INSTRUCTIONS:']);
      worksheet.addRow(['1. Admission Number: Unique identifier for each student (required)']);
      worksheet.addRow(['2. Student Name: Full name of the student (required)']);
      worksheet.addRow(['3. Standard: Must be one of: LKG, UKG, I, II, III, IV, V (required)']);
      worksheet.addRow(['4. Section: Section name like A, B (required)']);
      worksheet.addRow([]);
      worksheet.addRow(['NOTE: Fees will be automatically assigned based on the standard']);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=student_import_template.xlsx');
      
      await workbook.xlsx.write(res);
      return;
    }
    
    // Handle actual data export
    const query = { active: true };
    if (standard) query.standard = standard;
    
    const students = await Student.find(query)
      .populate('standard', 'name')
      .populate('section', 'name')
      .sort({ standard: 1, section: 1, admissionNo: 1 });
    
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Students');
    
    // Add headers
    worksheet.addRow([
      'Admission Number', 'Student Name', 'Standard', 'Section', 'Status'
    ]);
    
    // Add student data
    students.forEach(student => {
      worksheet.addRow([
        student.admissionNo,
        student.name,
        student.standard?.name || '',
        student.section?.name || '',
        student.active ? 'Active' : 'Inactive'
      ]);
    });
    
    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    
    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 20;
    });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=students_export_${Date.now()}.xlsx`);
    
    await workbook.xlsx.write(res);
    
  } catch (error) {
    console.error('Error exporting students:', error);
    res.status(500).json({ message: error.message });
  }
};

// Import students from Excel
export const importStudents = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Get standard filter from query parameter if provided
    const { standard: standardFilter } = req.query;
    let selectedStandardId = null;
    
    if (standardFilter) {
      const Standard = (await import('../models/Standard.js')).default;
      const standard = await Standard.findById(standardFilter);
      if (!standard) {
        return res.status(400).json({ message: 'Invalid standard selected' });
      }
      selectedStandardId = standard._id;
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      return res.status(400).json({ message: 'No worksheet found in the Excel file' });
    }

    const students = [];
    let importedCount = 0;
    let skippedCount = 0;
    const errors = [];

    console.log('Starting student import process...');
    console.log('Total rows in worksheet:', worksheet.rowCount);

    // Skip header row (row 1)
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      
      // Skip empty rows
      if (!row.values || row.values.length < 4) {
        continue;
      }
      
      // Expected format: Admission Number, Student Name, Standard, Section
      const [, admissionNo, name, standardName, sectionName] = row.values;
      
      console.log(`Row ${rowNumber}: Processing - Admission: ${admissionNo}, Name: ${name}, Standard: ${standardName}, Section: ${sectionName}`);
      
      if (!admissionNo || !name || (!standardName && !selectedStandardId) || !sectionName) {
        skippedCount++;
        errors.push(`Row ${rowNumber}: Missing required data (admission number, name, standard, or section)`);
        continue;
      }

      // Check if student already exists
      const existingStudent = await Student.findOne({ admissionNo: admissionNo.toString() });
      if (existingStudent) {
        skippedCount++;
        errors.push(`Row ${rowNumber}: Student with admission number ${admissionNo} already exists`);
        continue;
      }

      // Find standard
      let standardId = selectedStandardId;
      if (!standardId && standardName) {
        const Standard = (await import('../models/Standard.js')).default;
        const standard = await Standard.findOne({ 
          name: standardName.toString().trim()
        });
        if (standard) {
          standardId = standard._id;
        } else {
          errors.push(`Row ${rowNumber}: Standard '${standardName}' not found in database`);
          skippedCount++;
          continue;
        }
      }

      // Find section
      const Section = (await import('../models/Section.js')).default;
      const section = await Section.findOne({ 
        name: sectionName.toString().trim()
      });
      
      if (!section) {
        errors.push(`Row ${rowNumber}: Section '${sectionName}' not found in database`);
        skippedCount++;
        continue;
      }

      // Get fee structure for the standard
      const feeStructure = await FeeStructure.findOne({ standard: standardId });
      let feeComponents = [];
      
      if (feeStructure) {
        feeComponents = feeStructure.fees.map(fee => ({
          key: fee.key,
          enabled: !fee.optional,
          customAmount: fee.amount
        }));
      }

      const studentData = {
        admissionNo: admissionNo.toString().trim(),
        name: name.toString().trim(),
        standard: standardId,
        section: section._id,
        feeComponents,
        active: true
      };

      try {
        const student = await Student.create(studentData);
        students.push(student);
        importedCount++;
        console.log(`Row ${rowNumber}: Successfully imported student ${name}`);
      } catch (error) {
        console.error(`Row ${rowNumber}: Error creating student:`, error);
        errors.push(`Row ${rowNumber}: Failed to create student - ${error.message}`);
        skippedCount++;
      }
    }

    console.log(`Import completed: ${importedCount} imported, ${skippedCount} skipped`);

    res.json({
      success: true,
      message: `Import completed successfully. ${importedCount} students imported, ${skippedCount} skipped.`,
      imported: importedCount,
      skipped: skippedCount,
      errors: errors.slice(0, 10), // Limit errors shown
      students: students.slice(0, 5) // Show first 5 imported students
    });

  } catch (error) {
    console.error('Error importing students:', error);
    res.status(500).json({ 
      success: false,
      message: 'Import failed: ' + error.message 
    });
  }
};

// Get students with fees information
export const getStudentsWithFees = async (req, res) => {
  try {
    const { standard, section, page = 1, limit = 50 } = req.query;
    
    const query = { active: true };
    if (standard) query.standard = standard;
    if (section) query.section = section;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const students = await Student.find(query)
      .populate('standard', 'name')
      .populate('section', 'name')
      .populate('busRoute', 'name busFee')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ admissionNo: 1 });
    
    const total = await Student.countDocuments(query);
    
    // Calculate fee information for each student
    const studentsWithFees = await Promise.all(students.map(async (student) => {
      // Get fee structure for this student's standard
      const feeStructure = await FeeStructure.findOne({ standard: student.standard });
      
      let totalFees = 0;
      
      if (feeStructure && student.feeComponents) {
        const studentFeeMap = Object.fromEntries(
          student.feeComponents.map(fc => [fc.key, fc])
        );
        
        const applicableFees = feeStructure.fees.filter(fee => 
          !fee.optional || studentFeeMap[fee.key]?.enabled
        );
        
        totalFees = applicableFees.reduce((sum, fee) => 
          sum + (studentFeeMap[fee.key]?.customAmount || fee.amount), 0
        );
      }
      
      return {
        ...student.toJSON(),
        totalFees,
        feeStatus: 'pending' // This would be calculated from payment records
      };
    }));
    
    res.json({
      students: studentsWithFees,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error getting students with fees:', error);
    res.status(500).json({ message: error.message });
  }
};