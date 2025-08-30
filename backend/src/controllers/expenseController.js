import Expense from '../models/Expense.js';
import AcademicYear from '../models/AcademicYear.js';

// Get all expenses with filters
export const getAllExpenses = async (req, res) => {
  try {
    const { 
      academicYear, 
      category, 
      startDate, 
      endDate, 
      status,
      page = 1,
      limit = 50
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (academicYear) {
      filter.academicYear = academicYear;
    } else {
      // Default to current academic year if not specified
      const currentYear = await AcademicYear.findOne({ isCurrent: true });
      if (currentYear) {
        filter.academicYear = currentYear._id;
      }
    }
    
    if (category) {
      filter.category = category;
    }
    
    if (status) {
      filter.status = status;
    }
    
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [expenses, totalCount] = await Promise.all([
      Expense.find(filter)
        .populate('academicYear', 'name displayName')
        .populate('approvedBy', 'name')
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Expense.countDocuments(filter)
    ]);
    
    res.json({
      expenses,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalCount,
        hasNext: skip + expenses.length < totalCount,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
};

// Get expense summary by category for an academic year
export const getExpenseSummary = async (req, res) => {
  try {
    const { academicYear } = req.query;
    
    let yearFilter = {};
    if (academicYear) {
      yearFilter.academicYear = academicYear;
    } else {
      const currentYear = await AcademicYear.findOne({ isCurrent: true });
      if (currentYear) {
        yearFilter.academicYear = currentYear._id;
      }
    }
    
    const summary = await Expense.aggregate([
      { $match: yearFilter },
      {
        $group: {
          _id: '$category',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' }
        }
      },
      {
        $sort: { totalAmount: -1 }
      }
    ]);
    
    // Get total expenses
    const totalExpenses = await Expense.aggregate([
      { $match: yearFilter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          totalCount: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      summary,
      totals: totalExpenses[0] || { totalAmount: 0, totalCount: 0 }
    });
  } catch (error) {
    console.error('Error fetching expense summary:', error);
    res.status(500).json({ error: 'Failed to fetch expense summary' });
  }
};

// Create new expense
export const createExpense = async (req, res) => {
  try {
    const {
      academicYear,
      category,
      subcategory,
      description,
      amount,
      date,
      paymentMethod,
      receiptNumber,
      vendorName,
      remarks
    } = req.body;
    
    // Validate required fields
    if (!category || !description || !amount) {
      return res.status(400).json({
        error: 'Category, description, and amount are required'
      });
    }
    
    // Get current academic year if not provided
    let yearId = academicYear;
    if (!yearId) {
      const currentYear = await AcademicYear.findOne({ isCurrent: true });
      if (!currentYear) {
        return res.status(400).json({
          error: 'No current academic year set. Please specify academic year.'
        });
      }
      yearId = currentYear._id;
    }
    
    const expense = new Expense({
      academicYear: yearId,
      category,
      subcategory,
      description,
      amount: parseFloat(amount),
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || 'Cash',
      receiptNumber,
      vendorName,
      remarks,
      approvedBy: req.user?.id, // Assuming auth middleware sets req.user
      status: 'Approved' // Auto-approve for now, can be changed later
    });
    
    await expense.save();
    await expense.populate('academicYear', 'name displayName');
    
    res.status(201).json({
      message: 'Expense created successfully',
      expense
    });
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({ error: 'Failed to create expense' });
  }
};

// Update expense
export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // Remove fields that shouldn't be updated directly
    delete updates.approvedBy;
    delete updates.createdAt;
    delete updates.updatedAt;
    
    const expense = await Expense.findByIdAndUpdate(
      id,
      { ...updates, amount: updates.amount ? parseFloat(updates.amount) : undefined },
      { new: true, runValidators: true }
    ).populate('academicYear', 'name displayName')
     .populate('approvedBy', 'name');
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json({
      message: 'Expense updated successfully',
      expense
    });
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(500).json({ error: 'Failed to update expense' });
  }
};

// Delete expense
export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    
    const expense = await Expense.findByIdAndDelete(id);
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json({
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ error: 'Failed to delete expense' });
  }
};

// Get expense categories
export const getExpenseCategories = async (req, res) => {
  try {
    const categories = [
      'Petty Cash',
      'Maintenance', 
      'Events',
      'Stationery',
      'Electricity',
      'Others'
    ];
    
    res.json(categories);
  } catch (error) {
    console.error('Error fetching expense categories:', error);
    res.status(500).json({ error: 'Failed to fetch expense categories' });
  }
};