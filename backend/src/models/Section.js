/**
 * @swagger
 * components:
 *   schemas:
 *     Section:
 *       type: object
 *       properties:
 *         name: { type: string, description: "Section name, e.g., 'A'" }
 *         standard: { type: string, description: "Standard ID" }
 */
import mongoose from 'mongoose';
const sectionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, // e.g., "A"
  standard: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true }
}, { timestamps: true });
sectionSchema.index({ name: 1, standard: 1 }, { unique: true });
export default mongoose.model('Section', sectionSchema);
