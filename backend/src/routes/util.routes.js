import { Router } from 'express';
import { backupAll, restore } from '../controllers/util.controller.js';

/**
 * @swagger
 * tags:
 *   name: Utilities
 *   description: Backup & Restore
 *
 * /utils/backup:
 *   get:
 *     tags: [Utilities]
 *     summary: Backup entire database
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Backup archive path }
 *
 * /utils/restore:
 *   post:
 *     tags: [Utilities]
 *     summary: Restore database from backup
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, description: Path to backup file }
 *     responses:
 *       200: { description: Restored }
 */
const router = Router();

router.get('/backup', backupAll);
router.post('/restore', restore);

export default router;
