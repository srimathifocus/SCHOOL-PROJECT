/**
 * @swagger
 * components:
 *   schemas:
 *     FeeStructure:
 *       type: object
 *       properties:
 *         standard: { type: string, description: "Standard ID" }
 *         fees:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               key: { type: string, description: "Stable key e.g., academic, bus, canteen" }
 *               name: { type: string }
 *               amount: { type: number, minimum: 0 }
 *               optional: { type: boolean, description: "true if optional per-student" }
 *         totalFee: { type: number, minimum: 0 }
 */
import mongoose from 'mongoose';
const feeItemSchema = new mongoose.Schema({
  key: { type: String, trim: true },
  name: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  optional: { type: Boolean, default: false }
}, { _id: false });

const feeStructureSchema = new mongoose.Schema({
  standard: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', unique: true, required: true },
  fees: { type: [feeItemSchema], default: [] },
  totalFee: { type: Number, required: true, min: 0 }
}, { timestamps: true });

export default mongoose.model('FeeStructure', feeStructureSchema);
