import { Router } from 'express';
import { login } from '../controllers/auth.controller.js';
import { celebrate, Joi, Segments } from 'celebrate';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication
 */
router.post('/login', celebrate({
  [Segments.BODY]: Joi.object({ email: Joi.string().email().required(), password: Joi.string().required() })
}), login);

export default router;
