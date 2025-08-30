import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  MoreHorizontal,
  User,
  GraduationCap,
  CreditCard,
  Bus,
  History,
  ChevronRight,
  Filter,
  Download,
  Upload,
} from "lucide-react";
import { get, post } from "../api";
import { useAuth } from "../AuthContext";
import SimpleStudentOnboarding from "./SimpleStudentOnboarding";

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
  academicYear: {
    _id: string;
    name: string;
    displayName: string;
  };
  phoneNumber?: string;
  active: boolean;

  // Fee summary
  totalFees?: number;
  paidFees?: number;
  balanceFees?: number;
  feeStatus?: "paid" | "partial" | "pending";

  // Transport info
  busRoute?: {
    _id: string;
    name: string;
    monthlyFee: number;
  };
  transportFeeStatus?: "paid" | "partial" | "pending";
}

interface StudentManagementProps {
  onNavigateToFees?: (studentId: string) => void;
  onNavigateToTransport?: (studentId: string) => void;
}

const ModernStudentManagement: React.FC<StudentManagementProps> = ({
  onNavigateToFees,
  onNavigateToTransport,
}) => {
  const { user, token } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>("");
  const [selectedStandard, setSelectedStandard] = useState<string>("");
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [standards, setStandards] = useState<any[]>([]);

  // Stats
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeStudents: 0,
    currentYearEnrollment: 0,
    totalFeesOutstanding: 0,
  });

  // Load data
  useEffect(() => {
    loadData();
  }, [selectedAcademicYear, selectedStandard]);

  const loadData = async () => {
    if (!user || !token) {
      setError("Authentication required");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Build query params
      const params = new URLSearchParams();
      if (selectedAcademicYear)
        params.append("academicYear", selectedAcademicYear);
      if (selectedStandard) params.append("standard", selectedStandard);

      const [studentsRes, academicYearsRes, standardsRes] = await Promise.all([
        get<any>(`/students/with-fees?${params.toString()}`),
        get<any[]>("/academic-years"),
        get<any[]>("/academic/standards"),
      ]);

      setStudents(studentsRes?.students || []);
      setAcademicYears(academicYearsRes || []);
      setStandards(standardsRes || []);

      // Calculate stats
      const studentList = studentsRes?.students || [];
      const currentYear = (academicYearsRes || []).find(
        (year: any) => year.isCurrent
      );
      const currentYearStudents = currentYear
        ? studentList.filter(
            (s: Student) => s.academicYear._id === currentYear._id
          )
        : [];

      setStats({
        totalStudents: studentList.length,
        activeStudents: studentList.filter((s: Student) => s.active).length,
        currentYearEnrollment: currentYearStudents.length,
        totalFeesOutstanding: studentList.reduce(
          (sum: number, s: Student) => sum + (s.balanceFees || 0),
          0
        ),
      });
    } catch (err: any) {
      console.error("Failed to load data:", err);
      setError("Failed to load student data");
    } finally {
      setLoading(false);
    }
  };

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.standard.name
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        student.section.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [students, searchTerm]);

  const handleStudentCreated = (newStudent: any) => {
    setShowOnboarding(false);
    loadData(); // Refresh the list
  };

  const handleNavigateToFees = (student: Student) => {
    if (onNavigateToFees) {
      onNavigateToFees(student._id);
    }
  };

  const getFeeStatusColor = (status?: string) => {
    switch (status) {
      case "paid":
        return "text-green-600 bg-green-100";
      case "partial":
        return "text-yellow-600 bg-yellow-100";
      case "pending":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  if (showOnboarding) {
    return (
      <SimpleStudentOnboarding
        onComplete={handleStudentCreated}
        onBack={() => setShowOnboarding(false)}
      />
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Student Management
            </h1>
            <p className="text-gray-600">
              Manage students across academic years with integrated fee tracking
            </p>
          </div>

          <button
            onClick={() => setShowOnboarding(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            Quick Add Student
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <User size={20} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Students</p>
                <p className="text-2xl font-semibold">{stats.totalStudents}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <GraduationCap size={20} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Students</p>
                <p className="text-2xl font-semibold">{stats.activeStudents}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <GraduationCap size={20} className="text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Current Year</p>
                <p className="text-2xl font-semibold">
                  {stats.currentYearEnrollment}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <CreditCard size={20} className="text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Outstanding Fees</p>
                <p className="text-2xl font-semibold">
                  ₹{stats.totalFeesOutstanding.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <select
            value={selectedAcademicYear}
            onChange={(e) => setSelectedAcademicYear(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Academic Years</option>
            {academicYears.map((year) => (
              <option key={year._id} value={year._id}>
                {year.displayName}
              </option>
            ))}
          </select>

          <select
            value={selectedStandard}
            onChange={(e) => setSelectedStandard(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Classes</option>
            {standards.map((std) => (
              <option key={std._id} value={std._id}>
                {std.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <button className="p-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg">
              <Upload size={16} />
            </button>
            <button className="p-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg">
              <Download size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Students List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading students...</p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <User size={48} className="text-gray-400 mx-auto mb-4" />
          <p className="text-lg text-gray-600">No students found</p>
          <p className="text-gray-500 mb-6">
            Get started by adding your first student
          </p>
          <button
            onClick={() => setShowOnboarding(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus size={20} />
            Add First Student
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-600">
              <div className="col-span-3">Student Details</div>
              <div className="col-span-2">Class & Section</div>
              <div className="col-span-2">Academic Year</div>
              <div className="col-span-2">Fee Status</div>
              <div className="col-span-2">Transport</div>
              <div className="col-span-1">Actions</div>
            </div>
          </div>

          {/* Student Rows */}
          <div className="divide-y divide-gray-200">
            {filteredStudents.map((student) => (
              <div key={student._id} className="px-6 py-4 hover:bg-gray-50">
                <div className="grid grid-cols-12 gap-4 items-center">
                  {/* Student Details */}
                  <div className="col-span-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="font-medium text-blue-600">
                          {student.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {student.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          #{student.admissionNo}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Class & Section */}
                  <div className="col-span-2">
                    <p className="font-medium">{student.standard.name}</p>
                    <p className="text-sm text-gray-500">
                      Section {student.section.name}
                    </p>
                  </div>

                  {/* Academic Year */}
                  <div className="col-span-2">
                    <p className="text-sm text-gray-900">
                      {student.academicYear.name}
                    </p>
                  </div>

                  {/* Fee Status */}
                  <div className="col-span-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getFeeStatusColor(
                            student.feeStatus
                          )}`}
                        >
                          {student.feeStatus || "pending"}
                        </span>
                      </div>
                      {student.balanceFees ? (
                        <p className="text-xs text-gray-500">
                          ₹{student.balanceFees.toLocaleString()} due
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Transport */}
                  <div className="col-span-2">
                    {student.busRoute ? (
                      <div className="flex items-center gap-2">
                        <Bus size={14} className="text-gray-400" />
                        <div>
                          <p className="text-sm">{student.busRoute.name}</p>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${getFeeStatusColor(
                              student.transportFeeStatus
                            )}`}
                          >
                            {student.transportFeeStatus || "not assigned"}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">
                        No transport
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="col-span-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleNavigateToFees(student)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Manage Fees"
                      >
                        <CreditCard size={14} />
                      </button>
                      <button
                        className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg"
                        title="View History"
                      >
                        <History size={14} />
                      </button>
                      <button className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg">
                        <MoreHorizontal size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination would go here if needed */}
        </div>
      )}
    </div>
  );
};

export default ModernStudentManagement;
