import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { createRoute, listRoutes, updateRoute, deleteRoute, studentsByRoute } from '../controllers/transport.controller.js';

const router = Router();

router.post('/routes', celebrate({ [Segments.BODY]: Joi.object({
  name: Joi.string().required(),
  code: Joi.string().required(),
  description: Joi.string().allow(''),
  busFee: Joi.number().min(0),
  active: Joi.boolean()
}) }), createRoute);

router.get('/routes', listRoutes);
router.put('/routes/:id', celebrate({ [Segments.BODY]: Joi.object({
  name: Joi.string(),
  code: Joi.string(),
  description: Joi.string().allow(''),
  busFee: Joi.number().min(0),
  active: Joi.boolean()
}) }), updateRoute);
router.delete('/routes/:id', deleteRoute);

router.get('/students', celebrate({ [Segments.QUERY]: Joi.object({
  routeId: Joi.string().allow(''),
  busNo: Joi.string().allow('')
}) }), studentsByRoute);

export default router;