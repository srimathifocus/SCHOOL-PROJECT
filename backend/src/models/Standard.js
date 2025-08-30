/**
 * @swagger
 * components:
 *   schemas:
 *     Standard:
 *       type: object
 *       properties:
 *         name: { type: string, description: "Standard name, e.g., 'Std 1'" }
 */
import mongoose from 'mongoose';
const standardSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true } // e.g., "Std 1"
}, { timestamps: true });
export default mongoose.model('Standard', standardSchema);
