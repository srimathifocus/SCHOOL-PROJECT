import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  DollarSign,
  Receipt,
  Clock,
  User,
  Edit3,
  Eye,
  CreditCard,
} from "lucide-react";
import { get, post } from "../api";

interface FeeComponent {
  key: string;
  name: string;
  total: number;
  paid: number;
  balance: number;
}

interface StudentFeeRecord {
  _id: string;
  name: string;
  admissionNo: string;
  standard: { name: string };
  section: { name: string };
  totalFees: number;
  paidTotal: number;
  balanceTotal: number;
  components: FeeComponent[];
  status: string;
  lastPaymentDate?: string;
}

const FeesManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<StudentFeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] =
    useState<StudentFeeRecord | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);

  // Payment dialog state
  const [paymentAmount, setPaymentAmount] = useState<number | "">("");
  const [paymentRemarks, setPaymentRemarks] = useState("");
  const [allocations, setAllocations] = useState<{ [key: string]: number }>({});
  const [autoAllocate, setAutoAllocate] = useState(true);

  const [stats, setStats] = useState({
    totalCollected: 0,
    totalOutstanding: 0,
    thisMonth: 0,
    totalStudents: 0,
  });

  const fetchStudentsWithFees = async () => {
    try {
      setLoading(true);
      const response = await get<any>("/students/with-fees");

      if (response?.students) {
        // Transform data to match our interface
        const transformedStudents: StudentFeeRecord[] = response.students.map(
          (student: any) => ({
            _id: student._id,
            name: student.name,
            admissionNo: student.admissionNo,
            standard: student.standard || { name: "Unknown" },
            section: student.section || { name: "Unknown" },
            totalFees: student.totalFees || 0,
            paidTotal: 0, // We'll calculate this from components
            balanceTotal: student.totalFees || 0,
            components:
              student.feeComponents?.map((fee: any) => ({
                key: fee.key,
                name: fee.key, // Use key as name for now
                total: fee.customAmount || 0,
                paid: 0, // Will be fetched from ledger
                balance: fee.customAmount || 0,
              })) || [],
            status: student.totalFees > 0 ? "Pending" : "Paid",
          })
        );

        // Fetch payment details for each student
        for (const student of transformedStudents) {
          try {
            const ledger = await get<any>(`/fees/ledger/${student._id}`);
            if (ledger?.components) {
              student.components = ledger.components;
              student.paidTotal = ledger.totals?.paid || 0;
              student.balanceTotal = ledger.totals?.balance || 0;
              student.status =
                student.balanceTotal === 0
                  ? "Paid"
                  : student.paidTotal > 0
                  ? "Partial"
                  : "Pending";
            }
          } catch (e) {
            // Continue with default values if ledger fetch fails
          }
        }

        setStudents(transformedStudents);

        // Calculate stats
        const collected = transformedStudents.reduce(
          (sum, s) => sum + s.paidTotal,
          0
        );
        const outstanding = transformedStudents.reduce(
          (sum, s) => sum + s.balanceTotal,
          0
        );

        setStats({
          totalCollected: collected,
          totalOutstanding: outstanding,
          thisMonth: 0, // Would need to filter by date
          totalStudents: transformedStudents.length,
        });
      }
    } catch (e: any) {
      setError(e?.message || "Failed to load student fees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentsWithFees();
  }, []);

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        const term = searchTerm.toLowerCase();
        return (
          student.name.toLowerCase().includes(term) ||
          student.admissionNo.toLowerCase().includes(term) ||
          student.standard.name.toLowerCase().includes(term)
        );
      }),
    [students, searchTerm]
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Paid":
        return "bg-green-100 text-green-800";
      case "Partial":
        return "bg-yellow-100 text-yellow-800";
      case "Pending":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handlePayment = async () => {
    if (!selectedStudent || !paymentAmount) return;

    try {
      const payload: any = {
        studentId: selectedStudent._id,
        amount: Number(paymentAmount),
        remarks: paymentRemarks,
      };

      // Add allocations if not auto-allocating
      if (!autoAllocate) {
        payload.allocations = Object.entries(allocations)
          .filter(([_, amount]) => amount > 0)
          .map(([key, amount]) => ({ key, amount }));
      }

      await post("/fees/collect", payload);
      alert("Payment collected successfully!");

      // Refresh data
      await fetchStudentsWithFees();
      setShowPaymentDialog(false);
      setSelectedStudent(null);
      setPaymentAmount("");
      setPaymentRemarks("");
      setAllocations({});
    } catch (e: any) {
      alert(e?.message || "Failed to collect payment");
    }
  };

  const openPaymentDialog = (student: StudentFeeRecord) => {
    setSelectedStudent(student);
    setShowPaymentDialog(true);
    setPaymentAmount("");
    setPaymentRemarks("");

    // Initialize allocations
    const initialAllocations: { [key: string]: number } = {};
    student.components.forEach((comp) => {
      initialAllocations[comp.key] = 0;
    });
    setAllocations(initialAllocations);
  };

  const handleAllocationChange = (key: string, value: number) => {
    setAllocations((prev) => ({
      ...prev,
      [key]: Math.max(0, value),
    }));

    // Update total payment amount
    const total = Object.values({ ...allocations, [key]: value }).reduce(
      (sum, val) => sum + val,
      0
    );
    setPaymentAmount(total);
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-700">{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Fees Management
          </h2>
          <p className="text-gray-600">
            Search students easily, edit fees and collect payments
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Collected</p>
              <p className="text-xl font-semibold text-green-700">
                ₹{stats.totalCollected.toLocaleString()}
              </p>
            </div>
            <DollarSign className="text-green-700" size={20} />
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Outstanding</p>
              <p className="text-xl font-semibold text-red-600">
                ₹{stats.totalOutstanding.toLocaleString()}
              </p>
            </div>
            <Clock className="text-red-600" size={20} />
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">This Month</p>
              <p className="text-xl font-semibold text-blue-900">
                ₹{stats.thisMonth.toLocaleString()}
              </p>
            </div>
            <Receipt className="text-blue-900" size={20} />
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Students</p>
              <p className="text-xl font-semibold text-gray-900">
                {stats.totalStudents}
              </p>
            </div>
            <User className="text-gray-600" size={20} />
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white border border-gray-200 rounded">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1 max-w-md">
              <Search
                size={16}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by name, admission no, or standard..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-900"
              />
            </div>
            <div className="text-sm text-gray-600">
              Found {filteredStudents.length} students
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Student
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Admission No
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Standard
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Total Fee
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Paid
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Balance
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Status
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-6 text-center text-sm text-gray-600"
                  >
                    No students found. Try adjusting your search.
                  </td>
                </tr>
              )}
              {filteredStudents.map((student) => (
                <tr
                  key={student._id}
                  className="border-t border-gray-200 hover:bg-gray-50"
                >
                  <td className="p-4 text-sm font-medium text-gray-900">
                    {student.name}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {student.admissionNo}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {student.standard.name}{" "}
                    {student.section.name && `- ${student.section.name}`}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    ₹{student.totalFees.toLocaleString()}
                  </td>
                  <td className="p-4 text-sm text-green-700 font-medium">
                    ₹{student.paidTotal.toLocaleString()}
                  </td>
                  <td className="p-4 text-sm text-red-600 font-medium">
                    ₹{student.balanceTotal.toLocaleString()}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded ${getStatusColor(
                        student.status
                      )}`}
                    >
                      {student.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => openPaymentDialog(student)}
                        className="text-blue-900 hover:text-blue-700 p-1 rounded hover:bg-blue-50"
                        title="Collect Payment"
                      >
                        <CreditCard size={16} />
                      </button>
                      <button
                        className="text-green-700 hover:text-green-600 p-1 rounded hover:bg-green-50"
                        title="View Ledger"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="text-gray-600 hover:text-gray-700 p-1 rounded hover:bg-gray-50"
                        title="Edit Student"
                      >
                        <Edit3 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Dialog */}
      {showPaymentDialog && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Collect Fee Payment</h3>
              <button
                onClick={() => setShowPaymentDialog(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            {/* Student Info */}
            <div className="bg-blue-50 p-4 rounded mb-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Name:</strong> {selectedStudent.name}
                </div>
                <div>
                  <strong>Admission No:</strong> {selectedStudent.admissionNo}
                </div>
                <div>
                  <strong>Standard:</strong> {selectedStudent.standard.name}
                </div>
                <div>
                  <strong>Current Balance:</strong>{" "}
                  <span className="text-red-600 font-semibold">
                    ₹{selectedStudent.balanceTotal.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Fee Components */}
            <div className="mb-4">
              <h4 className="font-medium mb-3">Fee Components Breakdown</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedStudent.components.map((component) => (
                  <div
                    key={component.key}
                    className="flex justify-between items-center p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <span className="font-medium">{component.name}</span>
                      <div className="text-xs text-gray-600">
                        Paid: ₹{component.paid.toLocaleString()} | Balance: ₹
                        {component.balance.toLocaleString()}
                      </div>
                    </div>
                    {!autoAllocate && (
                      <input
                        type="number"
                        placeholder="Amount"
                        value={allocations[component.key] || ""}
                        onChange={(e) =>
                          handleAllocationChange(
                            component.key,
                            Number(e.target.value) || 0
                          )
                        }
                        max={component.balance}
                        className="w-24 px-2 py-1 border rounded text-sm"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Form */}
            <div className="space-y-4">
              <div>
                <label className="flex items-center space-x-2 mb-3">
                  <input
                    type="checkbox"
                    checked={autoAllocate}
                    onChange={(e) => setAutoAllocate(e.target.checked)}
                  />
                  <span>Auto-allocate payment (pay in fee order)</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Payment Amount
                </label>
                <input
                  type="number"
                  placeholder="Enter amount"
                  value={paymentAmount}
                  onChange={(e) =>
                    setPaymentAmount(Number(e.target.value) || "")
                  }
                  max={selectedStudent.balanceTotal}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Payment remarks"
                  value={paymentRemarks}
                  onChange={(e) => setPaymentRemarks(e.target.value)}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {paymentAmount !== "" && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                  <div className="flex justify-between text-sm">
                    <span>Payment Amount:</span>
                    <span className="font-semibold">
                      ₹{Number(paymentAmount).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Remaining Balance:</span>
                    <span className="font-semibold text-orange-600">
                      ₹
                      {(
                        selectedStudent.balanceTotal - Number(paymentAmount)
                      ).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  onClick={() => setShowPaymentDialog(false)}
                  className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePayment}
                  disabled={!paymentAmount || Number(paymentAmount) <= 0}
                  className={`px-4 py-2 rounded text-white ${
                    paymentAmount && Number(paymentAmount) > 0
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-gray-400 cursor-not-allowed"
                  }`}
                >
                  Collect Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeesManagement;
