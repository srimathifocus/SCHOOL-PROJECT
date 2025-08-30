import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { allowRoles } from '../middleware/role.js';
import * as Auth from './auth.routes.js';
import staffRouter from './staff.routes.js';
import academicRouter from './academic.routes.js';
import studentRouter from './student.routes.js';
import feeRouter from './fee.routes.js';
import reportRouter from './report.routes.js';
import utilRouter from './util.routes.js';
import dashboardRouter from './dashboard.routes.js';
import transportRouter from './transport.routes.js';
import academicYearRouter from './academicYear.js';
import expenseRouter from './expense.js';
import busPaymentRouter from './busPayment.js';

const router = Router();

router.use('/auth', Auth.default);
router.use('/staff', auth, allowRoles('admin'), staffRouter);
router.use('/academic', auth, allowRoles('admin'), academicRouter);
router.use('/students', auth, allowRoles('admin','accounts'), studentRouter);
router.use('/fees', auth, allowRoles('admin','accounts'), feeRouter);
router.use('/reports', auth, allowRoles('admin','accounts'), reportRouter);
router.use('/utils', auth, allowRoles('admin'), utilRouter);
router.use('/dashboard', auth, allowRoles('admin','accounts'), dashboardRouter);
router.use('/transport', auth, allowRoles('admin','accounts'), transportRouter);
router.use('/academic-years', auth, allowRoles('admin'), academicYearRouter);
router.use('/expenses', auth, allowRoles('admin','accounts'), expenseRouter);
router.use('/bus-payments', auth, allowRoles('admin','accounts'), busPaymentRouter);

export default router;
