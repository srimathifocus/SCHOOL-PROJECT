import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  Calendar,
  DollarSign,
  Edit2,
  Trash2,
  Filter,
  Download,
  Receipt,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { get, post, put, del } from "../api";

interface AcademicYear {
  _id: string;
  name: string;
  displayName: string;
}

interface Expense {
  _id: string;
  academicYear: AcademicYear;
  category: string;
  subcategory?: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  receiptNumber?: string;
  vendorName?: string;
  remarks?: string;
  status: string;
  approvedBy?: { name: string };
  createdAt: string;
}

interface ExpenseSummary {
  _id: string;
  totalAmount: number;
  count: number;
  avgAmount: number;
}

const EXPENSE_CATEGORIES = [
  "Petty Cash",
  "Maintenance",
  "Events",
  "Stationery",
  "Electricity",
  "Others",
];

const PAYMENT_METHODS = ["Cash", "Bank Transfer", "Cheque", "UPI", "Card"];

const ExpenseManagement: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary[]>([]);
  const [totals, setTotals] = useState({ totalAmount: 0, totalCount: 0 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Form data
  const [formData, setFormData] = useState({
    academicYear: "",
    category: "",
    subcategory: "",
    description: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "Cash",
    receiptNumber: "",
    vendorName: "",
    remarks: "",
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [expensesRes, academicYearsRes, summaryRes] = await Promise.all([
        get<any>("/expenses", {
          params: {
            academicYear: selectedAcademicYear,
            category: selectedCategory,
            startDate,
            endDate,
          },
        }),
        get<AcademicYear[]>("/academic-years"),
        get<any>("/expenses/summary", {
          params: { academicYear: selectedAcademicYear },
        }),
      ]);

      setExpenses(expensesRes?.expenses || []);
      setAcademicYears(academicYearsRes || []);
      setSummary(summaryRes?.summary || []);
      setTotals(summaryRes?.totals || { totalAmount: 0, totalCount: 0 });

      // Set default academic year to current if not selected
      if (!selectedAcademicYear && academicYearsRes?.length > 0) {
        const current = academicYearsRes.find((y) => y.isCurrent);
        if (current) {
          setSelectedAcademicYear(current._id);
        }
      }

      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedAcademicYear, selectedCategory, startDate, endDate]);

  const filteredExpenses = useMemo(() => {
    if (!searchTerm) return expenses;

    return expenses.filter(
      (expense) =>
        expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.vendorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.receiptNumber?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [expenses, searchTerm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        ...formData,
        amount: parseFloat(formData.amount),
      };

      if (editingExpense) {
        await put(`/expenses/${editingExpense._id}`, payload);
      } else {
        await post("/expenses", payload);
      }

      await loadData();
      resetForm();
      setShowCreateModal(false);
      setEditingExpense(null);
    } catch (err: any) {
      alert(err.message || "Failed to save expense");
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      academicYear: expense.academicYear._id,
      category: expense.category,
      subcategory: expense.subcategory || "",
      description: expense.description,
      amount: expense.amount.toString(),
      date: expense.date.split("T")[0],
      paymentMethod: expense.paymentMethod,
      receiptNumber: expense.receiptNumber || "",
      vendorName: expense.vendorName || "",
      remarks: expense.remarks || "",
    });
    setShowCreateModal(true);
  };

  const handleDelete = async (expenseId: string) => {
    if (!confirm("Are you sure you want to delete this expense?")) return;

    try {
      await del(`/expenses/${expenseId}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to delete expense");
    }
  };

  const resetForm = () => {
    setFormData({
      academicYear: selectedAcademicYear,
      category: "",
      subcategory: "",
      description: "",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "Cash",
      receiptNumber: "",
      vendorName: "",
      remarks: "",
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-gray-100 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Expense Management
          </h2>
          <p className="text-gray-600">
            Track and manage school expenses by academic year
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingExpense(null);
            setShowCreateModal(true);
          }}
          className="bg-blue-900 text-white px-4 py-2 rounded-lg hover:bg-blue-800 flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Expenses</p>
              <p className="text-2xl font-semibold text-gray-900">
                ₹{totals.totalAmount.toLocaleString()}
              </p>
            </div>
            <DollarSign className="text-red-600" size={24} />
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Records</p>
              <p className="text-2xl font-semibold text-gray-900">
                {totals.totalCount}
              </p>
            </div>
            <Receipt className="text-blue-600" size={24} />
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">This Month</p>
              <p className="text-2xl font-semibold text-gray-900">
                ₹
                {expenses
                  .filter(
                    (e) => new Date(e.date).getMonth() === new Date().getMonth()
                  )
                  .reduce((sum, e) => sum + e.amount, 0)
                  .toLocaleString()}
              </p>
            </div>
            <Calendar className="text-green-600" size={24} />
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg per Day</p>
              <p className="text-2xl font-semibold text-gray-900">
                ₹
                {totals.totalCount > 0
                  ? Math.round(totals.totalAmount / 30)
                  : 0}
              </p>
            </div>
            <TrendingUp className="text-purple-600" size={24} />
          </div>
        </div>
      </div>

      {/* Category Summary */}
      {summary.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg mb-6">
          <div className="p-4 border-b">
            <h3 className="text-lg font-medium text-gray-900">
              Expense by Category
            </h3>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {summary.map((cat) => (
                <div key={cat._id} className="text-center">
                  <div className="text-sm text-gray-600 mb-1">{cat._id}</div>
                  <div className="text-lg font-semibold text-gray-900">
                    ₹{cat.totalAmount.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">
                    {cat.count} entries
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg mb-6">
        <div className="p-4 border-b">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Filter size={16} className="mr-2" />
            Filters
          </h3>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Academic Year
              </label>
              <select
                value={selectedAcademicYear}
                onChange={(e) => setSelectedAcademicYear(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">All Years</option>
                {academicYears.map((year) => (
                  <option key={year._id} value={year._id}>
                    {year.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">All Categories</option>
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search description, vendor, receipt..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Date
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Category
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Description
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Amount
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Payment Method
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Vendor
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    No expenses found. Try adjusting your filters or add a new
                    expense.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((expense) => (
                  <tr
                    key={expense._id}
                    className="border-t border-gray-200 hover:bg-gray-50"
                  >
                    <td className="p-4 text-sm text-gray-900">
                      {new Date(expense.date).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-sm text-gray-900">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                        {expense.category}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-900">
                      <div
                        className="max-w-xs truncate"
                        title={expense.description}
                      >
                        {expense.description}
                      </div>
                      {expense.subcategory && (
                        <div className="text-xs text-gray-500">
                          {expense.subcategory}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-sm font-semibold text-red-600">
                      ₹{expense.amount.toLocaleString()}
                    </td>
                    <td className="p-4 text-sm text-gray-900">
                      {expense.paymentMethod}
                    </td>
                    <td className="p-4 text-sm text-gray-900">
                      {expense.vendorName || "-"}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(expense)}
                          className="text-blue-600 hover:text-blue-700 p-1 rounded hover:bg-blue-50"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(expense._id)}
                          className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingExpense ? "Edit Expense" : "Add New Expense"}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingExpense(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Academic Year *
                  </label>
                  <select
                    value={formData.academicYear}
                    onChange={(e) =>
                      setFormData({ ...formData, academicYear: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Academic Year</option>
                    {academicYears.map((year) => (
                      <option key={year._id} value={year._id}>
                        {year.displayName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Category</option>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) =>
                      setFormData({ ...formData, amount: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                  placeholder="Enter expense description"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        paymentMethod: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Receipt Number
                  </label>
                  <input
                    type="text"
                    value={formData.receiptNumber}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        receiptNumber: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Receipt/Invoice number"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vendor Name
                  </label>
                  <input
                    type="text"
                    value={formData.vendorName}
                    onChange={(e) =>
                      setFormData({ ...formData, vendorName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Vendor/Supplier name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subcategory
                  </label>
                  <input
                    type="text"
                    value={formData.subcategory}
                    onChange={(e) =>
                      setFormData({ ...formData, subcategory: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Optional subcategory"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Remarks
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) =>
                    setFormData({ ...formData, remarks: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                  placeholder="Additional notes or remarks"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingExpense(null);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-800"
                >
                  {editingExpense ? "Update" : "Create"} Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseManagement;
