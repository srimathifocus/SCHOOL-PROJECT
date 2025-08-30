# Simplified Student Management System

## Overview
The student management system has been simplified to focus on essential data only:

### Required Fields Only:
- **Admission Number**: Unique identifier for each student
- **Student Name**: Full name of the student  
- **Standard**: Class level (filtered to: I, II, III, IV, V, LKG, UKG)
- **Section**: Section within the standard (fetched from database)

## Features

### 1. Student Onboarding
- Simple single-form interface
- Only 4 required fields
- Standard dropdown filtered to allowed values
- Section dropdown populated based on selected standard
- Real-time validation

### 2. Student Management
- Clean table view with essential information
- Search by admission number or name
- Filter by standard
- Pagination for large datasets
- Edit/Delete functionality

### 3. Import/Export Functionality

#### Export Students
- Export all students or filter by standard
- Excel format (.xlsx)
- Includes: Admission Number, Name, Standard, Section, Status

#### Import Students
- Select standard first
- Upload Excel file with required columns
- Required columns: "Admission Number", "Student Name"
- Download sample Excel template
- Bulk import with error handling

### Sample Excel Format
```
| Admission Number | Student Name |
|------------------|--------------|
| ADM001          | John Doe     |
| ADM002          | Jane Smith   |
```

## How to Use

### Adding Students Manually
1. Click "Add Student" button
2. Fill in the 4 required fields:
   - Admission Number
   - Student Name  
   - Standard (select from dropdown)
   - Section (select based on chosen standard)
3. Click "Add Student" to save

### Importing Students from Excel
1. Click "Import" button
2. Select the standard for import
3. Click "Download Sample" to get template
4. Fill the Excel template with student data
5. Upload the completed file
6. Click "Import" to process

### Exporting Student Data
1. Optionally filter by standard
2. Click "Export" button
3. Excel file will be downloaded automatically

## Standards Supported
Only these standards are supported:
- **LKG** (Lower Kindergarten)
- **UKG** (Upper Kindergarten)  
- **I** (Standard 1)
- **II** (Standard 2)
- **III** (Standard 3)
- **IV** (Standard 4)
- **V** (Standard 5)

## Integration with Fees Management
- Student data automatically integrates with fees management
- Fees can be assigned based on standard
- Student records link to fee collection system

## Technical Notes
- All unnecessary fields removed from frontend and backend
- Simplified API endpoints for better performance
- Excel import/export using XLSX library
- Real-time validation and error handling
- Responsive design for mobile/tablet access

## File Locations
- Student Management: `frontend/src/components/StudentManagement.tsx`
- Student Onboarding: `frontend/src/components/StudentOnboarding.tsx`
- Backend Models: `backend/src/models/Student.js`
- API Routes: `backend/src/routes/students.js`