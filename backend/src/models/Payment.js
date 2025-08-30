/**
 * @swagger
 * components:
 *   schemas:
 *     Payment:
 *       type: object
 *       required:
 *         - student
 *         - termNo
 *         - amount
 *       properties:
 *         student: { type: string, description: "Student ID" }
 *         termNo: { type: integer, description: "Term number (1, 2, 3, etc.)" }
 *         termName: { type: string, description: "Term name (Term 1, Term 2, etc.)" }
 *         amount: { type: number, minimum: 1 }
 *         date: { type: string, format: date-time }
 *         receiptNo: { type: string }
 *         paymentMethod: { type: string }
 *         remarks: { type: string }
 */
import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  termNo: { type: Number, required: true, min: 1 },
  termName: { type: String, required: true, trim: true }, // "Term 1", "Term 2", etc.
  amount: { type: Number, required: true, min: 1 },
  date: { type: Date, default: Date.now },
  receiptNo: { type: String, required: true, unique: true },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Cheque', 'UPI', 'Card'],
    default: 'Cash'
  },
  remarks: { type: String, trim: true },
  collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Allow multiple payments per student per term (for partial payments)
paymentSchema.index({ student: 1, termNo: 1 });
paymentSchema.index({ date: -1 });

// Auto-generate receipt number
paymentSchema.pre('save', async function(next) {
  if (this.isNew && !this.receiptNo) {
    try {
      const timestamp = Date.now();
      this.receiptNo = `RCPT_${timestamp}`;
    } catch (error) {
      console.error('Error generating receipt number:', error);
    }
  }
  next();
});

export default mongoose.model('Payment', paymentSchema);
