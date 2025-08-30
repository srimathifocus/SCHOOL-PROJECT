import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  qualification: {
    type: String,
    trim: true
  },
  contactNo: {
    type: String,
    trim: true
  },
  salaryInfo: {
    basic: {
      type: Number,
      default: 0
    },
    allowances: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    }
  },
  dateOfJoining: {
    type: Date
  },
  standards: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Standard'
  }],
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Calculate total salary before saving
staffSchema.pre('save', function(next) {
  if (this.salaryInfo && (this.salaryInfo.basic !== undefined || this.salaryInfo.allowances !== undefined)) {
    this.salaryInfo.total = (this.salaryInfo.basic || 0) + (this.salaryInfo.allowances || 0);
  }
  next();
});

// Calculate total salary before updating
staffSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate();
  if (update.salaryInfo && (update.salaryInfo.basic !== undefined || update.salaryInfo.allowances !== undefined)) {
    update.salaryInfo.total = (update.salaryInfo.basic || 0) + (update.salaryInfo.allowances || 0);
  }
  next();
});

export default mongoose.model('Staff', staffSchema);