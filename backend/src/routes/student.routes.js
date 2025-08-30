import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { 
  createStudent, 
  updateStudent, 
  deleteStudent, 
  listStudents, 
  getStudent, 
  searchByAdmissionNo, 
  getStudentsWithFees,
  exportStudents,
  importStudents 
} from '../controllers/student.controller.js';
import multer from 'multer';

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Please upload Excel files only.'), false);
    }
  }
});

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Students
 *   description: Student management
 *
 * /students:
 *   post:
 *     tags: [Students]
 *     summary: Create a student
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Student'
 *     responses:
 *       200:
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Student'
 *   get:
 *     tags: [Students]
 *     summary: List students
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: standard
 *         schema: { type: string }
 *         description: Standard ID
 *       - in: query
 *         name: section
 *         schema: { type: string }
 *         description: Section ID
 *       - in: query
 *         name: active
 *         schema: { type: boolean }
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: List of students
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Student'
 *
 * /students/{id}:
 *   put:
 *     tags: [Students]
 *     summary: Update a student
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Student'
 *     responses:
 *       200:
 *         description: Updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Student'
 *   delete:
 *     tags: [Students]
 *     summary: Delete a student
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Deleted
 *
 * /students/{id}/tc:
 *   post:
 *     tags: [Students]
 *     summary: Issue transfer certificate and deactivate student
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string }
 *     responses:
 *       200:
 *         description: TC issued
 */
// Create student with simplified validation
router.post('/', celebrate({ [Segments.BODY]: Joi.object({
  // Only essential fields for simplified student management
  name: Joi.string().required(),
  admissionNo: Joi.string().allow(''), // Optional - auto-generated if not provided
  standard: Joi.string().required(),
  section: Joi.string().required(),
  busRoute: Joi.string().allow(''), // Optional - for transport assignment
  feeComponents: Joi.array().items(Joi.object({ 
    key: Joi.string().required(), 
    enabled: Joi.boolean(), 
    customAmount: Joi.number().min(0) 
  })).optional() // Will be auto-generated based on standard
}) }), createStudent);

// List students with search and pagination
router.get('/', listStudents);

// Get students with fees and transport information (for modern management)
router.get('/with-fees', getStudentsWithFees);

// Export students to Excel
router.get('/export', exportStudents);

// Import students from Excel
router.post('/import', upload.single('file'), importStudents);

// Get students with fee summary (for fee management interface)
// router.get('/fee-summary', getStudentsWithFeeSummary); // Removed as not needed in simplified version

// Search by admission number (quick search)
router.get('/search/:admissionNo', celebrate({ 
  [Segments.PARAMS]: Joi.object({ admissionNo: Joi.string().required() }) 
}), searchByAdmissionNo);

// Get specific student by ID
router.get('/:id', celebrate({ 
  [Segments.PARAMS]: Joi.object({ id: Joi.string().required() }) 
}), getStudent);

// Update student with simplified validation
router.put('/:id', celebrate({ [Segments.BODY]: Joi.object({
  name: Joi.string(),
  admissionNo: Joi.string(),
  standard: Joi.string(),
  section: Joi.string(),
  active: Joi.boolean(),
  busRoute: Joi.string().allow('').allow(null), // Optional - for transport assignment
  feeComponents: Joi.array().items(Joi.object({ 
    key: Joi.string().required(), 
    enabled: Joi.boolean(), 
    customAmount: Joi.number().min(0) 
  }))
}) }), updateStudent);

router.delete('/:id', deleteStudent);

// Removed TC functionality and fee components update as not needed in simplified version

export default router;
