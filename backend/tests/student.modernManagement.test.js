/**
 * Modern Student Management System Tests
 * Tests for simplified onboarding and academic year-wise management
 */

import request from 'supertest';
import { expect } from 'chai';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import Student from '../src/models/Student.js';
import Standard from '../src/models/Standard.js';
import Section from '../src/models/Section.js';
import AcademicYear from '../src/models/AcademicYear.js';
import FeeStructure from '../src/models/FeeStructure.js';
import User from '../src/models/User.js';

describe('Modern Student Management API', () => {
  let authToken;
  let testUser;
  let currentAcademicYear;
  let testStandard;
  let testSection;
  let testFeeStructure;

  before(async () => {
    // Connect to test database if not already connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/schoolproject-test');
    }

    // Clear test collections
    await Promise.all([
      Student.deleteMany({}),
      Standard.deleteMany({}),
      Section.deleteMany({}),
      AcademicYear.deleteMany({}),
      FeeStructure.deleteMany({}),
      User.deleteMany({})
    ]);
  });

  beforeEach(async () => {
    // Create test user and auth token
    testUser = await User.create({
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin'
    });

    authToken = jwt.sign(
      { id: testUser._id, role: testUser.role },
      process.env.JWT_SECRET || 'testsecret',
      { expiresIn: '1d' }
    );

    // Create current academic year
    currentAcademicYear = await AcademicYear.create({
      name: '2024-25',
      displayName: 'Academic Year 2024-2025',
      startDate: new Date('2024-06-01'),
      endDate: new Date('2025-05-31'),
      isCurrent: true
    });

    // Create test standard and section
    testStandard = await Standard.create({
      name: 'Class 1',
      description: 'First Standard'
    });

    testSection = await Section.create({
      name: 'A',
      standard: testStandard._id,
      capacity: 30
    });

    // Create fee structure
    testFeeStructure = await FeeStructure.create({
      standard: testStandard._id,
      academicYear: currentAcademicYear._id,
      fees: [
        { key: 'tuition', name: 'Tuition Fee', amount: 5000, optional: false },
        { key: 'books', name: 'Books Fee', amount: 1000, optional: true },
        { key: 'uniform', name: 'Uniform Fee', amount: 500, optional: true }
      ]
    });
  });

  afterEach(async () => {
    // Clean up test data
    await Promise.all([
      Student.deleteMany({}),
      Standard.deleteMany({}),
      Section.deleteMany({}),
      AcademicYear.deleteMany({}),
      FeeStructure.deleteMany({}),
      User.deleteMany({})
    ]);
  });

  after(async () => {
    await mongoose.connection.close();
  });

  describe('POST /api/students - Simplified Onboarding', () => {
    it('should create student with minimum required fields', async () => {
      const studentData = {
        name: 'John Doe',
        standard: testStandard._id.toString(),
        section: testSection._id.toString(),
        admissionNo: 'STD001'
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(200);
      expect(response.body).to.have.property('name', 'John Doe');
      expect(response.body).to.have.property('admissionNo', 'STD001');
      expect(response.body).to.have.property('academicYear');
      expect(response.body.academicYear).to.equal(currentAcademicYear._id.toString());
      expect(response.body).to.have.property('active', true);
      
      // Should have fee components set up
      expect(response.body).to.have.property('feeComponents');
      expect(response.body.feeComponents).to.be.an('array').with.length.greaterThan(0);
    });

    it('should create student with all optional fields', async () => {
      const studentData = {
        name: 'Jane Smith',
        standard: testStandard._id.toString(),
        section: testSection._id.toString(),
        admissionNo: 'STD002',
        nameInTamil: 'ஜேன் ஸ்மித்',
        fatherName: 'Robert Smith',
        motherName: 'Mary Smith',
        phoneNumber: '9876543210',
        dateOfBirth: '2010-05-15',
        gender: 'F',
        address: '123 Main Street',
        pinCode: '600001',
        bloodGroup: 'A+',
        religion: 'christian',
        community: 'bc',
        emailAddress: 'jane@example.com'
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(200);
      expect(response.body).to.have.property('name', 'Jane Smith');
      expect(response.body).to.have.property('nameInTamil', 'ஜேன் ஸ்மித்');
      expect(response.body).to.have.property('fatherName', 'Robert Smith');
      expect(response.body).to.have.property('phoneNumber', '9876543210');
      expect(response.body).to.have.property('emailAddress', 'jane@example.com');
    });

    it('should auto-generate admission number when not provided', async () => {
      const studentData = {
        name: 'Auto Admission',
        standard: testStandard._id.toString(),
        section: testSection._id.toString()
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(200);
      expect(response.body).to.have.property('admissionNo');
      expect(response.body.admissionNo).to.match(/^STD\d{4}$/); // Format: STD0001
    });

    it('should use current academic year when not specified', async () => {
      const studentData = {
        name: 'Current Year Student',
        standard: testStandard._id.toString(),
        section: testSection._id.toString()
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(200);
      expect(response.body).to.have.property('academicYear');
      expect(response.body.academicYear).to.equal(currentAcademicYear._id.toString());
    });

    it('should return error for missing mandatory fields', async () => {
      const studentData = {
        name: 'Missing Fields'
        // Missing standard and section
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(400);
      expect(response.body).to.have.property('message');
      expect(response.body.message).to.include('Missing required fields');
    });

    it('should return error for duplicate admission number', async () => {
      // Create first student
      const firstStudent = {
        name: 'First Student',
        standard: testStandard._id.toString(),
        section: testSection._id.toString(),
        admissionNo: 'DUP001'
      };

      await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(firstStudent);

      // Try to create second student with same admission number
      const duplicateStudent = {
        name: 'Duplicate Student',
        standard: testStandard._id.toString(),
        section: testSection._id.toString(),
        admissionNo: 'DUP001'
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(duplicateStudent);

      expect(response.status).to.equal(400);
      expect(response.body).to.have.property('message');
      expect(response.body.message).to.include('Admission number already exists');
    });

    it('should return error when no current academic year exists', async () => {
      // Remove current academic year
      await AcademicYear.updateOne(
        { _id: currentAcademicYear._id },
        { $set: { isCurrent: false } }
      );

      const studentData = {
        name: 'No Year Student',
        standard: testStandard._id.toString(),
        section: testSection._id.toString()
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(400);
      expect(response.body).to.have.property('message');
      expect(response.body.message).to.include('No current academic year found');
    });
  });

  describe('GET /api/students/with-fees - Modern Management View', () => {
    let testStudents;

    beforeEach(async () => {
      // Create test students with different academic years and fee statuses
      testStudents = await Promise.all([
        Student.create({
          name: 'Current Year Student 1',
          standard: testStandard._id,
          section: testSection._id,
          admissionNo: 'CY001',
          academicYear: currentAcademicYear._id,
          feeComponents: [
            { key: 'tuition', enabled: true, customAmount: 5000 },
            { key: 'books', enabled: true, customAmount: 1000 }
          ]
        }),
        Student.create({
          name: 'Current Year Student 2', 
          standard: testStandard._id,
          section: testSection._id,
          admissionNo: 'CY002',
          academicYear: currentAcademicYear._id,
          feeComponents: [
            { key: 'tuition', enabled: true, customAmount: 5000 }
          ]
        })
      ]);
    });

    it('should get students with fees information', async () => {
      const response = await request(app)
        .get('/api/students/with-fees')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).to.equal(200);
      expect(response.body).to.have.property('students');
      expect(response.body).to.have.property('pagination');
      
      const students = response.body.students;
      expect(students).to.be.an('array').with.length(2);
      
      // Check fee information is included
      students.forEach(student => {
        expect(student).to.have.property('totalFees');
        expect(student).to.have.property('paidFees');
        expect(student).to.have.property('balanceFees');
        expect(student).to.have.property('feeStatus');
        expect(student).to.have.property('standard');
        expect(student).to.have.property('section');
        expect(student).to.have.property('academicYear');
      });
    });

    it('should filter students by academic year', async () => {
      // Create another academic year and student
      const prevAcademicYear = await AcademicYear.create({
        name: '2023-24',
        displayName: 'Academic Year 2023-2024',
        startDate: new Date('2023-06-01'),
        endDate: new Date('2024-05-31'),
        isCurrent: false
      });

      await Student.create({
        name: 'Previous Year Student',
        standard: testStandard._id,
        section: testSection._id,
        admissionNo: 'PY001',
        academicYear: prevAcademicYear._id
      });

      // Filter by current academic year
      const response = await request(app)
        .get('/api/students/with-fees')
        .query({ academicYear: currentAcademicYear._id.toString() })
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).to.equal(200);
      expect(response.body.students).to.have.length(2); // Only current year students
      
      response.body.students.forEach(student => {
        expect(student.academicYear._id).to.equal(currentAcademicYear._id.toString());
      });
    });

    it('should filter students by standard', async () => {
      // Create another standard and student
      const anotherStandard = await Standard.create({
        name: 'Class 2',
        description: 'Second Standard'
      });

      const anotherSection = await Section.create({
        name: 'A',
        standard: anotherStandard._id,
        capacity: 30
      });

      await Student.create({
        name: 'Different Standard Student',
        standard: anotherStandard._id,
        section: anotherSection._id,
        admissionNo: 'DS001',
        academicYear: currentAcademicYear._id
      });

      // Filter by original standard
      const response = await request(app)
        .get('/api/students/with-fees')
        .query({ standard: testStandard._id.toString() })
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).to.equal(200);
      expect(response.body.students).to.have.length(2); // Only Class 1 students
      
      response.body.students.forEach(student => {
        expect(student.standard._id).to.equal(testStandard._id.toString());
      });
    });

    it('should include transport information when available', async () => {
      // This test would be expanded when BusRoute model is available
      const response = await request(app)
        .get('/api/students/with-fees')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).to.equal(200);
      
      const students = response.body.students;
      students.forEach(student => {
        expect(student).to.have.property('transportFeeStatus');
        // Since no bus routes are assigned, should be 'not assigned'
        expect(student.transportFeeStatus).to.equal('not assigned');
      });
    });

    it('should handle pagination correctly', async () => {
      const response = await request(app)
        .get('/api/students/with-fees')
        .query({ page: 1, limit: 1 })
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).to.equal(200);
      expect(response.body.students).to.have.length(1);
      expect(response.body.pagination).to.deep.include({
        total: 2,
        page: 1,
        limit: 1,
        pages: 2
      });
    });
  });

  describe('Student Academic Progression', () => {
    it('should track academic year properly in student record', async () => {
      const studentData = {
        name: 'Progression Student',
        standard: testStandard._id.toString(),
        section: testSection._id.toString(),
        admissionNo: 'PROG001'
      };

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${authToken}`)
        .send(studentData);

      expect(response.status).to.equal(200);
      
      // Verify the student is associated with current academic year
      const createdStudent = await Student.findById(response.body._id);
      expect(createdStudent.academicYear.toString()).to.equal(currentAcademicYear._id.toString());
    });

    it('should allow querying students by academic year for year-wise management', async () => {
      // Create students in different academic years
      const prevAcademicYear = await AcademicYear.create({
        name: '2023-24',
        displayName: 'Academic Year 2023-2024',
        startDate: new Date('2023-06-01'),
        endDate: new Date('2024-05-31'),
        isCurrent: false
      });

      await Student.create({
        name: 'Previous Year Student',
        standard: testStandard._id,
        section: testSection._id,
        admissionNo: 'PREV001',
        academicYear: prevAcademicYear._id
      });

      await Student.create({
        name: 'Current Year Student',
        standard: testStandard._id,
        section: testSection._id,
        admissionNo: 'CURR001',
        academicYear: currentAcademicYear._id
      });

      // Query current year students
      const currentYearStudents = await Student.find({
        academicYear: currentAcademicYear._id
      }).populate('academicYear', 'name displayName');

      expect(currentYearStudents).to.have.length(1);
      expect(currentYearStudents[0].name).to.equal('Current Year Student');
      expect(currentYearStudents[0].academicYear.name).to.equal('2024-25');

      // Query previous year students
      const previousYearStudents = await Student.find({
        academicYear: prevAcademicYear._id
      }).populate('academicYear', 'name displayName');

      expect(previousYearStudents).to.have.length(1);
      expect(previousYearStudents[0].name).to.equal('Previous Year Student');
      expect(previousYearStudents[0].academicYear.name).to.equal('2023-24');
    });
  });
});