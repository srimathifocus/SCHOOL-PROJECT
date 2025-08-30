import express from 'express';
import {
  getAllExpenses,
  getExpenseSummary,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseCategories
} from '../controllers/expenseController.js';

const router = express.Router();

// GET /api/expenses - Get all expenses with filters
router.get('/', getAllExpenses);

// GET /api/expenses/summary - Get expense summary by category
router.get('/summary', getExpenseSummary);

// GET /api/expenses/categories - Get available expense categories
router.get('/categories', getExpenseCategories);

// POST /api/expenses - Create new expense
router.post('/', createExpense);

// PUT /api/expenses/:id - Update expense
router.put('/:id', updateExpense);

// DELETE /api/expenses/:id - Delete expense
router.delete('/:id', deleteExpense);

export default router;