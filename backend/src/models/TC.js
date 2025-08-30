/**
 * @swagger
 * components:
 *   schemas:
 *     TC:
 *       type: object
 *       properties:
 *         student: { type: string, description: "Student ID" }
 *         tcNo: { type: string }
 *         date: { type: string, format: date-time }
 *         reason: { type: string }
 *         filePath: { type: string, description: "Generated PDF path" }
 */
import mongoose from 'mongoose';
const tcSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, unique: true },
  tcNo: { type: String, required: true, unique: true },
  date: { type: Date, default: Date.now },
  reason: { type: String, trim: true },
  filePath: { type: String } // generated PDF path
}, { timestamps: true });
export default mongoose.model('TC', tcSchema);
