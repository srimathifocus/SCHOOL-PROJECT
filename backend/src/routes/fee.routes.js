import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { setFee, getFeeStructures, deleteFeeStructure, collectPayment, studentLedger, standardReport, sectionReport } from '../controllers/fee.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Fees
 *   description: Fee management & reports
 *
 * /fees/structure:
 *   post:
 *     tags: [Fees]
 *     summary: Set fee structure for a standard
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [standard, fees]
 *             properties:
 *               standard: { type: string }
 *               fees:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     key: { type: string }
 *                     name: { type: string }
 *                     amount: { type: number }
 *                     optional: { type: boolean }
 *   get:
 *     tags: [Fees]
 *     summary: Get fee structures (all or by standard)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: standard
 *         schema: { type: string }
 *     responses:
 *       200: { description: List or single }
 * /fees/structure/{standardId}:
 *   delete:
 *     tags: [Fees]
 *     summary: Delete fee structure by standard
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: standardId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Deleted }
 *
 * /fees/collect:
 *   post:
 *     tags: [Fees]
 *     summary: Collect a fee payment and generate receipt
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId, amount]
 *             properties:
 *               studentId: { type: string }
 *               amount: { type: number, minimum: 1 }
 *               remarks: { type: string }
 *               allocations:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     key: { type: string }
 *                     amount: { type: number }
 *     responses:
 *       200: { description: Payment created with receipt }
 *
 * /fees/ledger/{id}:
 *   get:
 *     tags: [Fees]
 *     summary: Get student ledger
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ledger }
 *
 * /fees/report/standard:
 *   get:
 *     tags: [Fees]
 *     summary: Standard-wise report
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: standardId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       200: { description: Report }
 *
 * /fees/report/section:
 *   get:
 *     tags: [Fees]
 *     summary: Section-wise report
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: sectionId
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       200: { description: Report }
 */
router.post('/structure', celebrate({ [Segments.BODY]: Joi.object({
  standard: Joi.string().required(),
  fees: Joi.array().items(Joi.object({
    key: Joi.string().allow(''),
    name: Joi.string().required(),
    amount: Joi.number().min(0).required(),
    optional: Joi.boolean().default(false)
  })).min(1).required()
}) }), setFee);
router.get('/structure', getFeeStructures);
router.delete('/structure/:standardId', celebrate({ [Segments.PARAMS]: Joi.object({ standardId: Joi.string().required() }) }), deleteFeeStructure);
router.post('/collect', celebrate({ [Segments.BODY]: Joi.object({
  studentId: Joi.string().required(),
  amount: Joi.number().min(1).required(),
  remarks: Joi.string().allow(''),
  allocations: Joi.array().items(Joi.object({ key: Joi.string().required(), amount: Joi.number().min(0).required() }))
}) }), collectPayment);
router.get('/ledger/:id', studentLedger);
router.get('/report/standard', standardReport);
router.get('/report/section', sectionReport);

export default router;
