import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  DollarSign,
  X,
  Bus,
  MapPin,
  Users,
  Filter,
  Check,
  Clock,
  UserPlus,
  Calendar,
} from "lucide-react";
import { get, post, del, put } from "../api";
import { useAuth } from "../AuthContext";

interface BusRoute {
  _id?: string;
  id?: string;
  name: string;
  code: string;
  description?: string;
  busFee?: number;
  active?: boolean;
}

interface Student {
  _id: string;
  name: string;
  admissionNo: string;
  standard: {
    _id: string;
    name: string;
  };
  section: {
    _id: string;
    name: string;
  };
  busRoute?: {
    _id: string;
    name: string;
    code: string;
    busFee: number;
  };
  active: boolean;
}

interface BusPayment {
  _id: string;
  student: {
    _id: string;
    name: string;
    admissionNo: string;
  };
  busRoute: {
    _id: string;
    name: string;
    code: string;
  };
  month: string;
  monthName: string;
  amount: number;
  paidAmount: number;
  balanceAmount: number;
  status: "Pending" | "Paid" | "Partial";
  dueDate: string;
  paymentDate?: string;
  paymentMethod?: string;
  receiptNumber?: string;
}

interface Standard {
  _id: string;
  name: string;
}

interface Section {
  _id: string;
  name: string;
}

const Transport: React.FC = () => {
  const { user, token } = useAuth();
  const [busRoutes, setBusRoutes] = useState<BusRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "routes" | "students" | "payments"
  >("routes");

  // Route management
  const [newRoute, setNewRoute] = useState({
    name: "",
    code: "",
    description: "",
    busFee: 2000,
  });

  // Student management
  const [students, setStudents] = useState<Student[]>([]);
  const [busStudents, setBusStudents] = useState<Student[]>([]);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [showStudentOnboarding, setShowStudentOnboarding] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    standardId: "",
    sectionId: "",
    routeId: "",
    hasTransport: "all", // all, yes, no
  });

  // Payment management
  const [busPayments, setBusPayments] = useState<BusPayment[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
  });
  const [paymentFilter, setPaymentFilter] = useState<
    "all" | "paid" | "pending" | "partial"
  >("all");

  // Load initial data
  useEffect(() => {
    if (!user || !token) {
      setError("Authentication required");
      setLoading(false);
      return;
    }

    loadInitialData();
  }, [user, token]);

  // Load payments when month or tab changes
  useEffect(() => {
    if (activeTab === "payments" && user && token) {
      loadBusPayments();
    }
  }, [activeTab, selectedMonth, user, token]);

  const loadInitialData = async () => {
    try {
      await Promise.all([
        loadBusRoutes(),
        loadStandards(),
        loadSections(),
        loadStudents(),
      ]);
    } catch (error) {
      console.error("Failed to load initial data:", error);
    }
  };

  const loadBusRoutes = async () => {
    try {
      const routes = await get<BusRoute[]>("/transport/routes");
      setBusRoutes(Array.isArray(routes) ? routes : []);
      setError(null);
    } catch (e: any) {
      console.error("Failed to load bus routes:", e);
      setError(e?.message || "Failed to load bus routes");
    } finally {
      setLoading(false);
    }
  };

  const loadStandards = async () => {
    try {
      const response = await get<Standard[]>("/academic/standards");
      setStandards(Array.isArray(response) ? response : []);
    } catch (e: any) {
      console.error("Failed to load standards:", e);
    }
  };

  const loadSections = async () => {
    try {
      const response = await get<Section[]>("/academic/sections");
      setSections(Array.isArray(response) ? response : []);
    } catch (e: any) {
      console.error("Failed to load sections:", e);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get<Student[]>("/students");
      const studentList = Array.isArray(response) ? response : [];
      setStudents(studentList);
      setBusStudents(studentList.filter((s) => s.busRoute));
    } catch (e: any) {
      console.error("Failed to load students:", e);
    }
  };

  const loadBusPayments = async () => {
    try {
      const response = await get<BusPayment[]>(
        `/bus-payments?month=${selectedMonth}`
      );
      setBusPayments(Array.isArray(response) ? response : []);
    } catch (e: any) {
      console.error("Failed to load bus payments:", e);
    }
  };

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const route = await post<BusRoute>("/transport/routes", {
        ...newRoute,
        active: true,
      });
      setBusRoutes((prev) => [...prev, route]);
      setNewRoute({ name: "", code: "", description: "", busFee: 2000 });
      setShowAddRoute(false);
    } catch (e: any) {
      alert(e?.message || "Failed to add bus route");
    }
  };

  const handleDeleteRoute = async (routeId: string) => {
    if (!confirm("Are you sure you want to delete this route?")) return;
    try {
      await del(`/transport/routes/${routeId}`);
      setBusRoutes((prev) => prev.filter((r) => (r._id || r.id) !== routeId));
    } catch (e: any) {
      alert(e?.message || "Failed to delete route");
    }
  };

  const assignStudentToRoute = async (studentId: string, routeId: string) => {
    try {
      const updatedStudent = await put<Student>(`/students/${studentId}`, {
        busRoute: routeId,
      });

      // Update students list
      setStudents((prev) =>
        prev.map((s) => (s._id === studentId ? updatedStudent : s))
      );

      // Update bus students list
      setBusStudents((prev) => {
        const existing = prev.find((s) => s._id === studentId);
        if (existing) {
          return prev.map((s) => (s._id === studentId ? updatedStudent : s));
        } else {
          return [...prev, updatedStudent];
        }
      });

      // Generate monthly payment for this student
      await post("/bus-payments/generate", {
        studentId,
        routeId,
        month: selectedMonth,
      });

      alert("Student assigned to transport successfully!");
      setShowStudentOnboarding(false);
    } catch (e: any) {
      alert(e?.message || "Failed to assign student to transport");
    }
  };

  const removeStudentFromRoute = async (studentId: string) => {
    if (
      !confirm("Are you sure you want to remove this student from transport?")
    )
      return;
    try {
      const updatedStudent = await put<Student>(`/students/${studentId}`, {
        busRoute: null,
      });

      setStudents((prev) =>
        prev.map((s) => (s._id === studentId ? updatedStudent : s))
      );

      setBusStudents((prev) => prev.filter((s) => s._id !== studentId));

      alert("Student removed from transport successfully!");
    } catch (e: any) {
      alert(e?.message || "Failed to remove student from transport");
    }
  };

  const collectPayment = async (
    paymentId: string,
    amount: number,
    method: string
  ) => {
    try {
      const response = await put<{ payment: BusPayment; message: string }>(
        `/bus-payments/${paymentId}/collect`,
        {
          paidAmount: amount,
          paymentMethod: method,
          paymentDate: new Date().toISOString(),
        }
      );

      // Update the payment in the list
      setBusPayments((prev) =>
        prev.map((p) => (p._id === paymentId ? response.payment : p))
      );

      alert(response.message || "Payment collected successfully!");
    } catch (e: any) {
      console.error("Payment collection error:", e);
      alert(e?.message || "Failed to collect payment");
    }
  };

  const generateMonthlyPayments = async () => {
    if (!confirm(`Generate bus payments for ${getMonthName(selectedMonth)}?`))
      return;
    try {
      await post("/bus-payments/generate", { month: selectedMonth });
      await loadBusPayments();
      alert("Monthly payments generated successfully!");
    } catch (e: any) {
      alert(e?.message || "Failed to generate monthly payments");
    }
  };

  const getMonthName = (monthStr: string) => {
    const [year, month] = monthStr.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  // Filter functions
  const getFilteredStudents = () => {
    return students.filter((student) => {
      if (filters.standardId && student.standard._id !== filters.standardId)
        return false;
      if (filters.sectionId && student.section._id !== filters.sectionId)
        return false;
      if (filters.hasTransport === "yes" && !student.busRoute) return false;
      if (filters.hasTransport === "no" && student.busRoute) return false;
      return true;
    });
  };

  const getFilteredBusStudents = () => {
    let filtered = busStudents;

    if (filters.routeId) {
      filtered = filtered.filter((s) => s.busRoute?._id === filters.routeId);
    }

    return filtered;
  };

  const getFilteredPayments = () => {
    let filtered = busPayments;

    if (filters.routeId) {
      filtered = filtered.filter((p) => p.busRoute._id === filters.routeId);
    }

    if (paymentFilter !== "all") {
      filtered = filtered.filter(
        (p) => p.status.toLowerCase() === paymentFilter
      );
    }

    return filtered;
  };

  const groupPaymentsByRoute = () => {
    const filtered = getFilteredPayments();
    const grouped: {
      [routeId: string]: { route: any; payments: BusPayment[] };
    } = {};

    filtered.forEach((payment) => {
      const routeId = payment.busRoute._id;
      if (!grouped[routeId]) {
        grouped[routeId] = {
          route: payment.busRoute,
          payments: [],
        };
      }
      grouped[routeId].payments.push(payment);
    });

    return Object.values(grouped);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading transport data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
                <Bus className="text-blue-600" size={28} />
                <span>Transport Management</span>
              </h1>
              <p className="text-gray-600 mt-1">
                Manage school bus routes, students, and payments
              </p>
            </div>
            <div className="flex space-x-3">
              {activeTab === "routes" && (
                <button
                  onClick={() => setShowAddRoute(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                >
                  <Plus size={20} />
                  <span>Add Route</span>
                </button>
              )}
              {activeTab === "students" && (
                <button
                  onClick={() => setShowStudentOnboarding(true)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                >
                  <UserPlus size={20} />
                  <span>Onboard Students</span>
                </button>
              )}
              {activeTab === "payments" && (
                <button
                  onClick={generateMonthlyPayments}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
                >
                  <Calendar size={20} />
                  <span>Generate Payments</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab("routes")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "routes"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center space-x-2">
                  <MapPin size={16} />
                  <span>Bus Routes</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab("students")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "students"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Users size={16} />
                  <span>Transport Students</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab("payments")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "payments"
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center space-x-2">
                  <DollarSign size={16} />
                  <span>Fee Payments</span>
                </div>
              </button>
            </nav>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Routes
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {busRoutes.length}
                </p>
              </div>
              <MapPin className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Transport Students
                </p>
                <p className="text-2xl font-bold text-green-600">
                  {busStudents.length}
                </p>
              </div>
              <Users className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  This Month Paid
                </p>
                <p className="text-2xl font-bold text-green-600">
                  {busPayments.filter((p) => p.status === "Paid").length}
                </p>
              </div>
              <Check className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Pending Payments
                </p>
                <p className="text-2xl font-bold text-red-600">
                  {busPayments.filter((p) => p.status === "Pending").length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "routes" && (
          <>
            {/* Add Route Form */}
            {showAddRoute && (
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Add New Route
                  </h3>
                  <button
                    onClick={() => setShowAddRoute(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X size={20} />
                  </button>
                </div>
                <form onSubmit={handleAddRoute}>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <input
                      type="text"
                      placeholder="Route Name *"
                      value={newRoute.name}
                      onChange={(e) =>
                        setNewRoute((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Route Code *"
                      value={newRoute.code}
                      onChange={(e) =>
                        setNewRoute((prev) => ({
                          ...prev,
                          code: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Bus Fee (₹) *"
                      value={newRoute.busFee}
                      onChange={(e) =>
                        setNewRoute((prev) => ({
                          ...prev,
                          busFee: parseInt(e.target.value) || 0,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={newRoute.description}
                      onChange={(e) =>
                        setNewRoute((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowAddRoute(false)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Add Route
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Routes List */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Bus Routes
                </h3>
              </div>
              <div className="p-6">
                {busRoutes.length === 0 ? (
                  <div className="text-center py-12">
                    <Bus className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">
                      No routes found
                    </h3>
                    <p className="mt-2 text-gray-600">
                      Get started by adding your first bus route.
                    </p>
                    <button
                      onClick={() => setShowAddRoute(true)}
                      className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center space-x-2"
                    >
                      <Plus size={16} />
                      <span>Add Route</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {busRoutes.map((route) => (
                      <div
                        key={route._id || route.id}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg text-gray-900 mb-1">
                              {route.name}
                            </h4>
                            <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                              <span>Code:</span>
                              <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                                {route.code}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              handleDeleteRoute(route._id || route.id || "")
                            }
                            className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                            title="Delete Route"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            <DollarSign size={16} className="text-green-600" />
                            <span className="font-bold text-green-700 text-lg">
                              ₹{route.busFee || 0}
                            </span>
                            <span className="text-sm text-gray-600">
                              per month
                            </span>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              route.active !== false
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {route.active !== false ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div className="text-center mt-3 pt-3 border-t border-gray-200">
                          <span className="text-sm text-gray-600">
                            Students:{" "}
                            {
                              busStudents.filter(
                                (s) =>
                                  s.busRoute?._id === (route._id || route.id)
                              ).length
                            }
                          </span>
                        </div>
                        {route.description && (
                          <p className="text-sm text-gray-600 italic mt-2">
                            {route.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Students Tab */}
        {activeTab === "students" && (
          <>
            {/* Student Onboarding Modal */}
            {showStudentOnboarding && (
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Onboard Students to Transport
                  </h3>
                  <button
                    onClick={() => setShowStudentOnboarding(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <select
                    value={filters.standardId}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        standardId: e.target.value,
                      }))
                    }
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">All Standards</option>
                    {standards.map((std) => (
                      <option key={std._id} value={std._id}>
                        {std.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filters.sectionId}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        sectionId: e.target.value,
                      }))
                    }
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">All Sections</option>
                    {sections.map((sec) => (
                      <option key={sec._id} value={sec._id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filters.hasTransport}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        hasTransport: e.target.value,
                      }))
                    }
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="all">All Students</option>
                    <option value="no">Without Transport</option>
                    <option value="yes">With Transport</option>
                  </select>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Filter size={16} />
                    <span>Showing {getFilteredStudents().length} students</span>
                  </div>
                </div>

                {/* Students List */}
                <div className="max-h-96 overflow-y-auto">
                  <div className="space-y-2">
                    {getFilteredStudents().map((student) => (
                      <div
                        key={student._id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <div>
                              <p className="font-medium text-gray-900">
                                {student.name}
                              </p>
                              <p className="text-sm text-gray-600">
                                {student.admissionNo} | {student.standard.name}{" "}
                                - {student.section.name}
                              </p>
                            </div>
                            {student.busRoute && (
                              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                {student.busRoute.name} (₹
                                {student.busRoute.busFee}/month)
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {!student.busRoute ? (
                            <select
                              onChange={(e) => {
                                if (e.target.value) {
                                  assignStudentToRoute(
                                    student._id,
                                    e.target.value
                                  );
                                }
                              }}
                              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              defaultValue=""
                            >
                              <option value="">Select Route</option>
                              {busRoutes
                                .filter((r) => r.active !== false)
                                .map((route) => (
                                  <option
                                    key={route._id || route.id}
                                    value={route._id || route.id}
                                  >
                                    {route.name} - ₹{route.busFee}
                                  </option>
                                ))}
                            </select>
                          ) : (
                            <button
                              onClick={() =>
                                removeStudentFromRoute(student._id)
                              }
                              className="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm"
                            >
                              Remove Transport
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Transport Students List */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Transport Students
                  </h3>
                  <div className="flex items-center space-x-4">
                    <select
                      value={filters.routeId}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          routeId: e.target.value,
                        }))
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Routes</option>
                      {busRoutes.map((route) => (
                        <option
                          key={route._id || route.id}
                          value={route._id || route.id}
                        >
                          {route.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {getFilteredBusStudents().length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">
                      No transport students found
                    </h3>
                    <p className="mt-2 text-gray-600">
                      Start by onboarding students to transport facility.
                    </p>
                    <button
                      onClick={() => setShowStudentOnboarding(true)}
                      className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors inline-flex items-center space-x-2"
                    >
                      <UserPlus size={16} />
                      <span>Onboard Students</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {busRoutes
                      .filter(
                        (route) =>
                          !filters.routeId ||
                          route._id === filters.routeId ||
                          route.id === filters.routeId
                      )
                      .map((route) => {
                        const routeStudents = getFilteredBusStudents().filter(
                          (s) => s.busRoute?._id === (route._id || route.id)
                        );
                        if (routeStudents.length === 0) return null;

                        return (
                          <div
                            key={route._id || route.id}
                            className="border border-gray-200 rounded-lg"
                          >
                            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <Bus className="text-blue-600" size={20} />
                                  <div>
                                    <h4 className="font-semibold text-gray-900">
                                      {route.name}
                                    </h4>
                                    <p className="text-sm text-gray-600">
                                      Code: {route.code} | Fee: ₹{route.busFee}
                                      /month
                                    </p>
                                  </div>
                                </div>
                                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                                  {routeStudents.length} students
                                </span>
                              </div>
                            </div>
                            <div className="p-6">
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {routeStudents.map((student) => (
                                  <div
                                    key={student._id}
                                    className="border border-gray-200 rounded-lg p-4"
                                  >
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <h5 className="font-medium text-gray-900">
                                          {student.name}
                                        </h5>
                                        <p className="text-sm text-gray-600 mt-1">
                                          {student.admissionNo}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                          {student.standard.name} -{" "}
                                          {student.section.name}
                                        </p>
                                      </div>
                                      <button
                                        onClick={() =>
                                          removeStudentFromRoute(student._id)
                                        }
                                        className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                                        title="Remove from Transport"
                                      >
                                        <X size={16} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Payments Tab */}
        {activeTab === "payments" && (
          <>
            {/* Payment Filters */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Month
                  </label>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Route
                  </label>
                  <select
                    value={filters.routeId}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        routeId: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">All Routes</option>
                    {busRoutes.map((route) => (
                      <option
                        key={route._id || route.id}
                        value={route._id || route.id}
                      >
                        {route.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Status
                  </label>
                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="all">All Payments</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <div className="text-sm text-gray-600">
                    <div>Showing: {getFilteredPayments().length} payments</div>
                    <div>Month: {getMonthName(selectedMonth)}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payments List */}
            <div className="space-y-6">
              {groupPaymentsByRoute().length === 0 ? (
                <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                  <DollarSign className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-4 text-lg font-medium text-gray-900">
                    No payments found
                  </h3>
                  <p className="mt-2 text-gray-600">
                    Generate monthly payments for {getMonthName(selectedMonth)}
                  </p>
                  <button
                    onClick={generateMonthlyPayments}
                    className="mt-4 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors inline-flex items-center space-x-2"
                  >
                    <Calendar size={16} />
                    <span>Generate Payments</span>
                  </button>
                </div>
              ) : (
                groupPaymentsByRoute().map(({ route, payments }) => (
                  <div
                    key={route._id}
                    className="bg-white rounded-lg border border-gray-200"
                  >
                    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Bus className="text-blue-600" size={20} />
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {route.name}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Code: {route.code}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4 text-sm">
                          <div className="text-green-600">
                            Paid:{" "}
                            {payments.filter((p) => p.status === "Paid").length}
                          </div>
                          <div className="text-red-600">
                            Pending:{" "}
                            {
                              payments.filter((p) => p.status === "Pending")
                                .length
                            }
                          </div>
                          <div className="text-yellow-600">
                            Partial:{" "}
                            {
                              payments.filter((p) => p.status === "Partial")
                                .length
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="space-y-4">
                        {payments.map((payment) => (
                          <div
                            key={payment._id}
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                          >
                            <div className="flex-1">
                              <div className="flex items-center space-x-4">
                                <div>
                                  <p className="font-medium text-gray-900">
                                    {payment.student.name}
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    {payment.student.admissionNo}
                                  </p>
                                </div>
                                <div className="text-sm text-gray-600">
                                  <p>Amount: ₹{payment.amount}</p>
                                  <p>Paid: ₹{payment.paidAmount || 0}</p>
                                  {payment.balanceAmount > 0 && (
                                    <p className="text-red-600">
                                      Balance: ₹{payment.balanceAmount}
                                    </p>
                                  )}
                                  <p>
                                    Due:{" "}
                                    {new Date(
                                      payment.dueDate
                                    ).toLocaleDateString()}
                                  </p>
                                </div>
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    payment.status === "Paid"
                                      ? "bg-green-100 text-green-800"
                                      : payment.status === "Partial"
                                      ? "bg-yellow-100 text-yellow-800"
                                      : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {payment.status}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              {payment.status !== "Paid" && (
                                <div className="flex items-center space-x-2">
                                  <input
                                    type="number"
                                    placeholder="Amount"
                                    min="0"
                                    max={payment.balanceAmount}
                                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                                    onKeyPress={(e) => {
                                      if (e.key === "Enter") {
                                        const amount = parseFloat(
                                          (e.target as HTMLInputElement).value
                                        );
                                        if (amount > 0) {
                                          collectPayment(
                                            payment._id,
                                            amount,
                                            "Cash"
                                          );
                                        }
                                      }
                                    }}
                                  />
                                  <select className="px-2 py-1 border border-gray-300 rounded text-sm">
                                    <option value="Cash">Cash</option>
                                    <option value="UPI">UPI</option>
                                    <option value="Bank Transfer">
                                      Bank Transfer
                                    </option>
                                    <option value="Cheque">Cheque</option>
                                  </select>
                                  <button
                                    onClick={(e) => {
                                      const container = (
                                        e.target as HTMLElement
                                      ).closest(".flex.items-center.space-x-2");
                                      const amountInput =
                                        container?.querySelector(
                                          "input"
                                        ) as HTMLInputElement;
                                      const methodSelect =
                                        container?.querySelector(
                                          "select"
                                        ) as HTMLSelectElement;
                                      const amount = parseFloat(
                                        amountInput?.value || "0"
                                      );
                                      if (amount > 0) {
                                        collectPayment(
                                          payment._id,
                                          amount,
                                          methodSelect?.value || "Cash"
                                        );
                                        // Clear the input
                                        if (amountInput) amountInput.value = "";
                                      } else {
                                        alert("Please enter a valid amount");
                                      }
                                    }}
                                    className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors"
                                  >
                                    Collect
                                  </button>
                                </div>
                              )}
                              {payment.status === "Paid" &&
                                payment.paymentDate && (
                                  <div className="text-sm text-gray-600 bg-green-50 p-2 rounded">
                                    <p className="text-green-800 font-medium">
                                      ✓ Paid: ₹{payment.paidAmount}
                                    </p>
                                    <p>
                                      Date:{" "}
                                      {new Date(
                                        payment.paymentDate
                                      ).toLocaleDateString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </p>
                                    <p>
                                      Method: {payment.paymentMethod || "Cash"}
                                    </p>
                                  </div>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Transport;
