/**
 * Academic Year Model
 * Manages academic years like 2024-25, 2025-26
 */
import mongoose from 'mongoose';

const academicYearSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true,
    unique: true // e.g., "2024-25"
  },
  displayName: { 
    type: String, 
    required: true, 
    trim: true // e.g., "September 2024 - August 2025"
  },
  startDate: { 
    type: Date, 
    required: true // September 1st
  },
  endDate: { 
    type: Date, 
    required: true // August 31st next year
  },
  isActive: { 
    type: Boolean, 
    default: false // Only one can be active at a time
  },
  isCurrent: { 
    type: Boolean, 
    default: false // Current academic year for new admissions
  },
  description: { 
    type: String, 
    trim: true 
  }
}, { 
  timestamps: true 
});

// Ensure only one active academic year
academicYearSchema.pre('save', async function(next) {
  if (this.isActive || this.isCurrent) {
    // Set all other years to inactive/non-current
    await mongoose.model('AcademicYear').updateMany(
      { _id: { $ne: this._id } },
      { 
        $set: { 
          isActive: this.isActive ? false : undefined,
          isCurrent: this.isCurrent ? false : undefined
        }
      }
    );
  }
  next();
});

academicYearSchema.index({ name: 1 }, { unique: true });
academicYearSchema.index({ isActive: 1 });
academicYearSchema.index({ isCurrent: 1 });

export default mongoose.model('AcademicYear', academicYearSchema);