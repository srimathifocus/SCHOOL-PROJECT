/**
 * Student History Model
 * Tracks academic progression and complete payment history across years
 */
import mongoose from 'mongoose';

const studentHistorySchema = new mongoose.Schema({
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Student', 
    required: true 
  },
  
  // Academic progression record
  academicRecords: [{
    academicYear: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'AcademicYear', 
      required: true 
    },
    standard: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Standard', 
      required: true 
    },
    section: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Section', 
      required: true 
    },
    admissionNo: { type: String, required: true },
    rollNo: { type: String },
    result: { 
      type: String, 
      enum: ['promoted', 'detained', 'transferred', 'completed'], 
      default: 'promoted' 
    },
    remarks: { type: String },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    isActive: { type: Boolean, default: false } // Only current year should be true
  }],
  
  // Complete payment history across all academic years
  paymentHistory: [{
    academicYear: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'AcademicYear', 
      required: true 
    },
    
    // Academic fees
    academicFees: {
      totalAmount: { type: Number, default: 0 },
      paidAmount: { type: Number, default: 0 },
      balanceAmount: { type: Number, default: 0 },
      
      components: [{
        name: { type: String, required: true },
        key: { type: String, required: true },
        totalAmount: { type: Number, default: 0 },
        paidAmount: { type: Number, default: 0 },
        balanceAmount: { type: Number, default: 0 }
      }],
      
      payments: [{
        paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
        amount: { type: Number, required: true },
        paymentDate: { type: Date, required: true },
        mode: { type: String, enum: ['cash', 'card', 'upi', 'bank_transfer', 'cheque'] },
        transactionId: { type: String },
        remarks: { type: String }
      }]
    },
    
    // Transport fees (monthly tracking)
    transportFees: {
      busRoute: { type: mongoose.Schema.Types.ObjectId, ref: 'BusRoute' },
      monthlyAmount: { type: Number, default: 0 },
      
      monthlyRecords: [{
        month: { type: Number, required: true, min: 1, max: 12 }, // 1-12
        year: { type: Number, required: true },
        totalAmount: { type: Number, default: 0 },
        paidAmount: { type: Number, default: 0 },
        balanceAmount: { type: Number, default: 0 },
        
        payments: [{
          paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'BusPayment' },
          amount: { type: Number, required: true },
          paymentDate: { type: Date, required: true },
          mode: { type: String, enum: ['cash', 'card', 'upi', 'bank_transfer', 'cheque'] },
          transactionId: { type: String },
          remarks: { type: String }
        }]
      }],
      
      totalAnnualAmount: { type: Number, default: 0 },
      totalPaidAmount: { type: Number, default: 0 },
      totalBalanceAmount: { type: Number, default: 0 }
    }
  }],
  
  // Summary statistics
  summary: {
    totalAcademicYears: { type: Number, default: 0 },
    totalAcademicFeesPaid: { type: Number, default: 0 },
    totalTransportFeesPaid: { type: Number, default: 0 },
    totalFeesOutstanding: { type: Number, default: 0 },
    lastPaymentDate: { type: Date },
    currentAcademicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear' },
    currentStandard: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard' }
  }
}, { 
  timestamps: true 
});

// Compound indexes for efficient querying
studentHistorySchema.index({ student: 1 });
studentHistorySchema.index({ student: 1, 'academicRecords.academicYear': 1 });
studentHistorySchema.index({ student: 1, 'paymentHistory.academicYear': 1 });

// Static method to initialize history for new student
studentHistorySchema.statics.initializeForStudent = async function(studentId, academicYearId, standardId, sectionId, admissionNo) {
  const existingHistory = await this.findOne({ student: studentId });
  
  if (!existingHistory) {
    // Create new history record
    return await this.create({
      student: studentId,
      academicRecords: [{
        academicYear: academicYearId,
        standard: standardId,
        section: sectionId,
        admissionNo: admissionNo,
        startDate: new Date(),
        isActive: true
      }],
      paymentHistory: [{
        academicYear: academicYearId,
        academicFees: {
          totalAmount: 0,
          paidAmount: 0,
          balanceAmount: 0,
          components: [],
          payments: []
        },
        transportFees: {
          monthlyAmount: 0,
          monthlyRecords: [],
          totalAnnualAmount: 0,
          totalPaidAmount: 0,
          totalBalanceAmount: 0
        }
      }],
      summary: {
        totalAcademicYears: 1,
        currentAcademicYear: academicYearId,
        currentStandard: standardId
      }
    });
  }
  
  return existingHistory;
};

// Method to promote student to next academic year
studentHistorySchema.methods.promoteToNextYear = async function(newAcademicYear, newStandard, newSection, result = 'promoted') {
  // Close current academic record
  const currentRecord = this.academicRecords.find(record => record.isActive);
  if (currentRecord) {
    currentRecord.isActive = false;
    currentRecord.endDate = new Date();
    currentRecord.result = result;
  }
  
  // Add new academic record
  this.academicRecords.push({
    academicYear: newAcademicYear,
    standard: newStandard,
    section: newSection,
    admissionNo: this.academicRecords[this.academicRecords.length - 1]?.admissionNo, // Keep same admission number
    startDate: new Date(),
    isActive: true
  });
  
  // Add new payment history record
  this.paymentHistory.push({
    academicYear: newAcademicYear,
    academicFees: {
      totalAmount: 0,
      paidAmount: 0,
      balanceAmount: 0,
      components: [],
      payments: []
    },
    transportFees: {
      monthlyAmount: 0,
      monthlyRecords: [],
      totalAnnualAmount: 0,
      totalPaidAmount: 0,
      totalBalanceAmount: 0
    }
  });
  
  // Update summary
  this.summary.totalAcademicYears = this.academicRecords.length;
  this.summary.currentAcademicYear = newAcademicYear;
  this.summary.currentStandard = newStandard;
  
  return await this.save();
};

export default mongoose.model('StudentHistory', studentHistorySchema);