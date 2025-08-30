import { Router } from 'express';
import { collectionByDate, outstanding, exportOutstanding } from '../controllers/report.controller.js';

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Collections, Outstanding & Ledgers
 *
 * /reports/collections:
 *   get:
 *     tags: [Reports]
 *     summary: List payments collected in a date range
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *         required: true
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *         required: true
 *     responses:
 *       200: { description: Collection list }
 *
 * /reports/outstanding:
 *   get:
 *     tags: [Reports]
 *     summary: List outstanding balances for active students
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Outstanding list }
 *
 * /reports/outstanding/export:
 *   get:
 *     tags: [Reports]
 *     summary: Export outstanding to Excel
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Export file path }
 */
const router = Router();

router.get('/collections', collectionByDate);
router.get('/outstanding', outstanding);
router.get('/outstanding/export', exportOutstanding);

export default router;
