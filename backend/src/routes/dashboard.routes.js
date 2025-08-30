import { Router } from 'express';
import Student from '../models/Student.js';
import Staff from '../models/Staff.js';
import Payment from '../models/Payment.js';
import FeeStructure from '../models/FeeStructure.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Summary widgets
 */

/**
 * @swagger
 * /dashboard/summary:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get dashboard summary (counts and fee totals)
 *     responses:
 *       200:
 *         description: Summary
 */
router.get('/summary', async (req, res) => {
  const totalActiveStudents = await Student.countDocuments({ active: true });
  const inactiveStudents = await Student.countDocuments({ active: false });
  const totalStaff = await Staff.countDocuments({ active: true });
  const collectedAgg = await Payment.aggregate([{ $group: { _id: null, sum: { $sum: '$amount' } } }]);
  const collected = collectedAgg.length ? collectedAgg[0].sum : 0;

  const standards = await FeeStructure.find({}, 'totalFee standard').lean();
  let totalDue = 0;
  for (const fs of standards) {
    const count = await Student.countDocuments({ standard: fs.standard, active: true });
    totalDue += (fs.totalFee || 0) * count;
  }

  res.json({
    counts: {
      students: totalActiveStudents,
      staff: totalStaff,
    },
    collected,
    totalDue,
    balance: Math.max(totalDue - collected, 0),
    quickLinks: [
      { name: 'Add Student', path: '/students' },
      { name: 'Collect Fee', path: '/fees/collect' },
      { name: 'Reports', path: '/reports' },
    ],
  });
});

export default router;
