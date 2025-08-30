/**
 * Bus Fee Payment Model
 * Manages monthly bus fee payments
 */
import mongoose from 'mongoose';

const busPaymentSchema = new mongoose.Schema({
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Student', 
    required: true 
  },

  busRoute: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'BusRoute', 
    required: true 
  },
  month: { 
    type: String, 
    required: true, // Format: "2024-09" (YYYY-MM)
    trim: true
  },
  monthName: { 
    type: String, 
    required: true, // "September 2024"
    trim: true
  },
  amount: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  paidAmount: { 
    type: Number, 
    default: 0, 
    min: 0 
  },
  balanceAmount: { 
    type: Number, 
    default: 0 
  },
  status: {
    type: String,
    enum: ['Pending', 'Paid', 'Partial'],
    default: 'Pending'
  },
  dueDate: { 
    type: Date, 
    required: true 
  },
  paymentDate: { 
    type: Date 
  },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Cheque', 'UPI', 'Card'],
    default: 'Cash'
  },
  receiptNumber: { 
    type: String, 
    trim: true 
  },
  remarks: { 
    type: String, 
    trim: true 
  },
  collectedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User'
  }
}, { 
  timestamps: true 
});

// Ensure unique payment per student per month
busPaymentSchema.index(
  { student: 1, month: 1 }, 
  { unique: true }
);

busPaymentSchema.index({ busRoute: 1, month: 1 });
busPaymentSchema.index({ status: 1 });
busPaymentSchema.index({ dueDate: 1 });

// Calculate balance before saving
busPaymentSchema.pre('save', function(next) {
  this.balanceAmount = this.amount - this.paidAmount;
  
  if (this.paidAmount === 0) {
    this.status = 'Pending';
  } else if (this.paidAmount >= this.amount) {
    this.status = 'Paid';
  } else {
    this.status = 'Partial';
  }
  
  next();
});

export default mongoose.model('BusPayment', busPaymentSchema);