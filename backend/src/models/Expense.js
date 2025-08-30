/**
 * School Expense Model
 * Manages school expenses by academic year
 */
import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  academicYear: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'AcademicYear', 
    required: true 
  },
  category: { 
    type: String, 
    required: true,
    enum: ['Petty Cash', 'Maintenance', 'Events', 'Stationery', 'Electricity', 'Others'],
    trim: true
  },
  subcategory: { 
    type: String, 
    trim: true // Optional subcategory for better organization
  },
  description: { 
    type: String, 
    required: true, 
    trim: true 
  },
  amount: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  date: { 
    type: Date, 
    required: true,
    default: Date.now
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
  vendorName: { 
    type: String, 
    trim: true 
  },
  approvedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' // Staff who approved the expense
  },
  remarks: { 
    type: String, 
    trim: true 
  },
  attachments: [{ 
    filename: String, 
    originalName: String, 
    path: String, 
    size: Number,
    uploadDate: { type: Date, default: Date.now }
  }],
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  }
}, { 
  timestamps: true 
});

expenseSchema.index({ academicYear: 1, category: 1 });
expenseSchema.index({ date: -1 });
expenseSchema.index({ status: 1 });

export default mongoose.model('Expense', expenseSchema);