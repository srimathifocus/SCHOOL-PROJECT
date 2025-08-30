import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { createStandard, listStandards, updateStandard, deleteStandard, createSection, listSections, updateSection, deleteSection, getAvailableClasses } from '../controllers/academic.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Academic
 *   description: Standards & Sections
 *
 * /academic/standards:
 *   post:
 *     tags: [Academic]
 *     summary: Create standard
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *     responses:
 *       200: { description: Created }
 *   get:
 *     tags: [Academic]
 *     summary: List standards
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List }
 *
 * /academic/sections:
 *   post:
 *     tags: [Academic]
 *     summary: Create section
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, standard]
 *             properties:
 *               name: { type: string }
 *               standard: { type: string }
 *     responses:
 *       200: { description: Created }
 *   get:
 *     tags: [Academic]
 *     summary: List sections
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: standard
 *         schema: { type: string }
 *         description: Standard ID
 *     responses:
 *       200: { description: List }
 */
router.post('/standards', celebrate({ [Segments.BODY]: Joi.object({ name: Joi.string().required() }) }), createStandard);
router.get('/standards', listStandards);
router.put('/standards/:id', celebrate({ [Segments.PARAMS]: Joi.object({ id: Joi.string().required() }), [Segments.BODY]: Joi.object({ name: Joi.string().required() }) }), updateStandard);
router.delete('/standards/:id', celebrate({ [Segments.PARAMS]: Joi.object({ id: Joi.string().required() }) }), deleteStandard);

router.post('/sections', celebrate({ [Segments.BODY]: Joi.object({ name: Joi.string().required(), standard: Joi.string().required() }) }), createSection);
router.get('/sections', listSections);
router.put('/sections/:id', celebrate({ [Segments.PARAMS]: Joi.object({ id: Joi.string().required() }), [Segments.BODY]: Joi.object({ name: Joi.string().required(), standard: Joi.string().required() }) }), updateSection);
router.delete('/sections/:id', celebrate({ [Segments.PARAMS]: Joi.object({ id: Joi.string().required() }) }), deleteSection);

// Get available classes with real-time data
router.get('/available-classes', getAvailableClasses);

export default router;
