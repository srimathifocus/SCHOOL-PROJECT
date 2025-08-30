import BusPayment from '../models/BusPayment.js';
import Student from '../models/Student.js';
import BusRoute from '../models/BusRoute.js';
import AcademicYear from '../models/AcademicYear.js';

// Get bus payments with filters
export const getBusPayments = async (req, res) => {
  try {
    const {
      busRoute,
      month,
      status,
      student,
      page = 1,
      limit = 50
    } = req.query;
    
    // Build filter
    const filter = {};
    
    if (busRoute) filter.busRoute = busRoute;
    if (month) filter.month = month;
    if (status) filter.status = status;
    if (student) filter.student = student;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [payments, totalCount] = await Promise.all([
      BusPayment.find(filter)
        .populate('student', 'name admissionNo')
        .populate('busRoute', 'name code busFee')
        .populate('collectedBy', 'name')
        .sort({ month: -1, dueDate: 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      BusPayment.countDocuments(filter)
    ]);
    
    // If no pagination requested, return just the payments array
    if (page === '1' && limit === '1000') {
      return res.json(payments);
    }
    
    res.json({
      payments,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalCount,
        hasNext: skip + payments.length < totalCount,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Error fetching bus payments:', error);
    res.status(500).json({ error: 'Failed to fetch bus payments' });
  }
};

// Get bus payment summary by route and month
export const getBusPaymentSummary = async (req, res) => {
  try {
    const { month } = req.query;
    
    let filter = {};
    if (month) filter.month = month;
    
    const summary = await BusPayment.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: 'busroutes',
          localField: 'busRoute',
          foreignField: '_id',
          as: 'route'
        }
      },
      { $unwind: '$route' },
      {
        $group: {
          _id: {
            routeId: '$busRoute',
            routeName: '$route.name',
            routeCode: '$route.code'
          },
          totalStudents: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          paidAmount: { $sum: '$paidAmount' },
          pendingAmount: { $sum: '$balanceAmount' },
          paidCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] }
          },
          partialCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Partial'] }, 1, 0] }
          },
          pendingCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { '_id.routeName': 1 }
      }
    ]);
    
    // Overall totals
    const overallTotals = await BusPayment.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          paidAmount: { $sum: '$paidAmount' },
          pendingAmount: { $sum: '$balanceAmount' },
          totalStudents: { $sum: 1 },
          paidCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] }
          },
          partialCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Partial'] }, 1, 0] }
          },
          pendingCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] }
          }
        }
      }
    ]);
    
    res.json({
      routeSummary: summary,
      overallTotals: overallTotals[0] || {
        totalAmount: 0,
        paidAmount: 0,
        pendingAmount: 0,
        totalStudents: 0,
        paidCount: 0,
        partialCount: 0,
        pendingCount: 0
      }
    });
  } catch (error) {
    console.error('Error fetching bus payment summary:', error);
    res.status(500).json({ error: 'Failed to fetch bus payment summary' });
  }
};

// Generate monthly bus payments for all bus students
export const generateMonthlyBusPayments = async (req, res) => {
  try {
    const { month, studentId, routeId } = req.body;
    
    if (!month) {
      return res.status(400).json({
        error: 'Month is required'
      });
    }

    // Generate month name from month string
    const [year, monthNum] = month.split('-');
    const date = new Date(parseInt(year), parseInt(monthNum) - 1);
    const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    let students = [];
    
    // If specific student and route provided, generate for that student
    if (studentId && routeId) {
      const student = await Student.findById(studentId).populate('busRoute');
      if (student && student.busRoute && student.busRoute._id.toString() === routeId) {
        students = [student];
      }
    } else {
      // Get all students with bus routes
      students = await Student.find({
        busRoute: { $exists: true, $ne: null },
        active: true
      }).populate('busRoute');
    }
    
    if (students.length === 0) {
      return res.json({
        message: 'No students with bus routes found',
        generated: 0
      });
    }
    
    let generated = 0;
    const errors = [];
    
    for (const student of students) {
      try {
        // Check if payment record already exists
        const existing = await BusPayment.findOne({
          student: student._id,
          month
        });
        
        if (existing) {
          continue; // Skip if already exists
        }
        
        // Calculate due date (5th of next month)
        const dueDate = new Date(parseInt(year), parseInt(monthNum), 5);
        
        const payment = new BusPayment({
          student: student._id,
          busRoute: student.busRoute._id,
          month,
          monthName,
          amount: student.busRoute.busFee || 0,
          dueDate
        });
        
        await payment.save();
        generated++;
      } catch (error) {
        errors.push({
          student: student.name,
          error: error.message
        });
      }
    }
    
    res.json({
      message: `Generated ${generated} bus payment records for ${monthName}`,
      generated,
      totalStudents: students.length,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Error generating bus payments:', error);
    res.status(500).json({ error: 'Failed to generate bus payments' });
  }
};

// Collect bus fee payment
export const collectBusPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      paidAmount,
      paymentMethod,
      receiptNumber,
      remarks
    } = req.body;
    
    if (!paidAmount || paidAmount <= 0) {
      return res.status(400).json({
        error: 'Valid payment amount is required'
      });
    }
    
    const payment = await BusPayment.findById(id);
    if (!payment) {
      return res.status(404).json({ error: 'Bus payment record not found' });
    }
    
    // Update payment
    payment.paidAmount += parseFloat(paidAmount);
    payment.paymentDate = new Date();
    payment.paymentMethod = paymentMethod || 'Cash';
    payment.receiptNumber = receiptNumber;
    payment.remarks = remarks;
    payment.collectedBy = req.user?.id;
    
    await payment.save(); // Pre-save hook will calculate balance and status
    
    await payment.populate([
      { path: 'student', select: 'name admissionNo' },
      { path: 'busRoute', select: 'name code busFee' }
    ]);
    
    res.json({
      message: 'Bus fee payment collected successfully',
      payment
    });
  } catch (error) {
    console.error('Error collecting bus payment:', error);
    res.status(500).json({ error: 'Failed to collect bus payment' });
  }
};

// Get pending bus payments for a route
export const getPendingPaymentsByRoute = async (req, res) => {
  try {
    const { routeId } = req.params;
    const { month } = req.query;
    
    const filter = {
      busRoute: routeId,
      status: { $in: ['Pending', 'Partial'] }
    };
    
    if (month) filter.month = month;
    
    const payments = await BusPayment.find(filter)
      .populate('student', 'name admissionNo')
      .populate('busRoute', 'name code busFee')
      .sort({ dueDate: 1, 'student.name': 1 });
    
    res.json(payments);
  } catch (error) {
    console.error('Error fetching pending payments by route:', error);
    res.status(500).json({ error: 'Failed to fetch pending payments' });
  }
};