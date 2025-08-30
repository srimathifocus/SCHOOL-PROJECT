/**
 * @swagger
 * components:
 *   schemas:
 *     Student:
 *       type: object
 *       required:
 *         - name
 *         - admissionNo
 *         - standard
 *         - section
 *       properties:
 *         name: { type: string }
 *         admissionNo: { type: string }
 *         standard: { type: string }
 *         section: { type: string }
 *         busRoute: { type: string }
 *         active: { type: boolean }
 */
import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  // Only essential fields for simplified student management
  name: { type: String, required: true, trim: true },
  admissionNo: { type: String, required: true, trim: true, unique: true },
  standard: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
  section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
  
  // Auto-generated fee components based on standard
  feeComponents: [{
    key: String,      // e.g., 'tuition', 'books', etc.
    enabled: Boolean, // whether this fee is applicable for this student
    customAmount: Number // custom amount if different from default
  }],
  
  // Transport management (optional)
  busRoute: { type: mongoose.Schema.Types.ObjectId, ref: 'BusRoute' },
  
  // System fields
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Create indexes for unique fields and frequently queried fields
studentSchema.index({ admissionNo: 1 }, { unique: true });
studentSchema.index({ name: 1 });
studentSchema.index({ standard: 1, section: 1 });
studentSchema.index({ busRoute: 1 });

// Pre-save middleware to auto-generate admission number if not provided
studentSchema.pre('save', async function(next) {
  if (this.isNew && (!this.admissionNo || this.admissionNo.trim() === '')) {
    try {
      // Auto-generate admission number based on current year and count
      const currentYear = new Date().getFullYear().toString().slice(-2);
      const count = await mongoose.model('Student').countDocuments({});
      this.admissionNo = `${currentYear}${String(count + 1).padStart(4, '0')}`;
    } catch (error) {
      console.error('Error generating admission number:', error);
    }
  }
  next();
});

export default mongoose.model('Student', studentSchema);
