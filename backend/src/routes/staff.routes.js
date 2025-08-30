import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { createStaff, updateStaff, deleteStaff, listStaff, assignStandards } from '../controllers/staff.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Staff
 *   description: Staff management
 *
 * /staff:
 *   post:
 *     tags: [Staff]
 *     summary: Create staff
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Staff'
 *     responses:
 *       200: { description: Created }
 *   get:
 *     tags: [Staff]
 *     summary: List staff
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: List
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Staff'
 *
 * /staff/{id}:
 *   put:
 *     tags: [Staff]
 *     summary: Update staff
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
 *             $ref: '#/components/schemas/Staff'
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Staff]
 *     summary: Delete staff
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Deleted }
 *
 * /staff/{id}/assign-standards:
 *   post:
 *     tags: [Staff]
 *     summary: Assign standards to staff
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
 *             type: object
 *             properties:
 *               standardIds:
 *                 type: array
 *                 items: { type: string }
 *     responses:
 *       200: { description: Assigned }
 */
router.post('/', celebrate({ 
  [Segments.BODY]: Joi.object({ 
    name: Joi.string().required(),
    qualification: Joi.string().allow(''),
    contactNo: Joi.string().allow(''),
    salaryInfo: Joi.object({
      basic: Joi.number().min(0),
      allowances: Joi.number().min(0)
    }).optional(),
    dateOfJoining: Joi.string().allow(''),
    standards: Joi.array().items(Joi.string()) 
  }) 
}), createStaff);
router.get('/', listStaff);
router.put('/:id', celebrate({ 
  [Segments.BODY]: Joi.object({ 
    name: Joi.string(),
    qualification: Joi.string().allow(''),
    contactNo: Joi.string().allow(''),
    salaryInfo: Joi.object({
      basic: Joi.number().min(0),
      allowances: Joi.number().min(0)
    }).optional(),
    dateOfJoining: Joi.string().allow(''),
    standards: Joi.array().items(Joi.string()) 
  }) 
}), updateStaff);
router.delete('/:id', deleteStaff);
router.post('/:id/assign-standards', celebrate({ [Segments.BODY]: Joi.object({ standardIds: Joi.array().items(Joi.string()).required() }) }), assignStandards);

export default router;
