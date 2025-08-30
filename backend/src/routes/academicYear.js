import express from 'express';
import {
  getAllAcademicYears,
  getCurrentAcademicYear,
  createAcademicYear,
  updateAcademicYear,
  setCurrentAcademicYear,
  deleteAcademicYear
} from '../controllers/academicYearController.js';

const router = express.Router();

// GET /api/academic-years - Get all academic years
router.get('/', getAllAcademicYears);

// GET /api/academic-years/current - Get current academic year
router.get('/current', getCurrentAcademicYear);

// POST /api/academic-years - Create new academic year
router.post('/', createAcademicYear);

// PUT /api/academic-years/:id - Update academic year
router.put('/:id', updateAcademicYear);

// PUT /api/academic-years/:id/set-current - Set as current academic year
router.put('/:id/set-current', setCurrentAcademicYear);

// DELETE /api/academic-years/:id - Delete academic year
router.delete('/:id', deleteAcademicYear);

export default router;