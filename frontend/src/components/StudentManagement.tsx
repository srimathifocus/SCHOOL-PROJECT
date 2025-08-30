import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Download,
  Upload,
  X,
  Users,
  BookOpen,
  Filter,
  FileDown,
  FileUp,
  Check,
  AlertCircle,
} from "lucide-react";
import { get, post, put, del, API_BASE } from "../api";
import { useAuth } from "../AuthContext";
import StudentOnboarding from "./StudentOnboarding";
import * as XLSX from "xlsx";

interface Student {
  _id?: string;
  id?: string;
  admissionNo: string;
  name: string;
  standard: {
    _id: string;
    name: string;
  };
  section: {
    _id: string;
    name: string;
  };
  standardId?: string;
  sectionId?: string;
  active?: boolean;
}

interface Standard {
  _id: string;
  name: string;
}

interface Section {
  _id: string;
  name: string;
  standard?: { _id: string; id?: string };
  standardId?: string;
}

interface StudentManagementProps {
  onNavigateToAcademic?: () => void;
}

const StudentManagement: React.FC<StudentManagementProps> = ({
  onNavigateToAcademic,
}) => {
  const { user, token } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [students, setStudents] = useState<Student[]>([]);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Filter states
  const [selectedStandardId, setSelectedStandardId] = useState<string>("");

  // Modal states
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  // Import modal states
  const [showImportModal, setShowImportModal] = useState(false);
  const [importStandardId, setImportStandardId] = useState<string>("");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const studentsPerPage = 10;

  // Load data on component mount
  useEffect(() => {
    if (!user || !token) {
      setError("Authentication required. Please log in to view student data.");
      setLoading(false);
      return;
    }

    loadData();
  }, [user, token]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [studentsRes, standardsRes, sectionsRes] = await Promise.all([
        get<any>("/students"),
        get<Standard[]>("/academic/standards"),
        get<Section[]>("/academic/sections"),
      ]);

      // Filter standards to only include I, II, III, IV, V, LKG, UKG
      const allowedStandards = ["I", "II", "III", "IV", "V", "LKG", "UKG"];
      const filteredStandards = (standardsRes || []).filter((std) =>
        allowedStandards.includes(std.name.toUpperCase())
      );

      // Handle the API response format - backend returns { students: [...], pagination: {...} }
      const studentsList = studentsRes?.students || studentsRes || [];
      setStudents(studentsList);
      setStandards(filteredStandards);
      setSections(sectionsRes || []);
      setError(null);
    } catch (err: any) {
      console.error("Failed to load data:", err);
      setError("Failed to load student data");
    } finally {
      setLoading(false);
    }
  };

  // Filter students
  const filteredStudents = useMemo(() => {
    // Ensure students is an array before filtering
    if (!Array.isArray(students)) {
      return [];
    }

    let filtered = students.filter(
      (student) =>
        student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.admissionNo.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Filter by selected standard
    if (selectedStandardId) {
      filtered = filtered.filter(
        (student) =>
          student.standard?._id === selectedStandardId ||
          student.standardId === selectedStandardId
      );
    }

    return filtered;
  }, [students, searchTerm, selectedStandardId]);

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / studentsPerPage);
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * studentsPerPage,
    currentPage * studentsPerPage
  );

  // Reset pagination when search/filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStandardId]);

  const handleDelete = async (student: Student) => {
    try {
      setLoading(true);
      await del(`/students/${student._id || student.id}`);
      await loadData(); // Reload data
      setShowDeleteModal(false);
      setStudentToDelete(null);
    } catch (err: any) {
      console.error("Failed to delete student:", err);
      setError("Failed to delete student");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (updatedStudent: Student) => {
    try {
      setLoading(true);
      await put(
        `/students/${updatedStudent._id || updatedStudent.id}`,
        updatedStudent
      );
      await loadData(); // Reload data
      setShowEditModal(false);
      setEditingStudent(null);
    } catch (err: any) {
      console.error("Failed to update student:", err);
      setError("Failed to update student");
    } finally {
      setLoading(false);
    }
  };

  // Export functionality
  const downloadSampleExcel = () => {
    const sampleData = [
      {
        "Admission Number": "ADM001",
        "Student Name": "John Doe",
      },
      {
        "Admission Number": "ADM002",
        "Student Name": "Jane Smith",
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "student_import_sample.xlsx");
  };

  const exportStudents = () => {
    const standardName = Array.isArray(standards)
      ? standards.find((s) => s._id === selectedStandardId)?.name || "All"
      : "All";
    const exportData = filteredStudents.map((student) => ({
      "Admission Number": student.admissionNo,
      "Student Name": student.name,
      Standard: student.standard?.name || "",
      Section: student.section?.name || "",
      Status: student.active ? "Active" : "Inactive",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(
      wb,
      `students_${standardName}_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  // Import functionality
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImportFile(file);
    }
  };

  const processImportFile = async () => {
    if (!importFile || !importStandardId) {
      setError("Please select a file and standard");
      return;
    }

    try {
      setImportLoading(true);

      const data = await importFile.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      // Process each row
      const studentsToImport = [];
      for (const row of jsonData as any[]) {
        const admissionNo = row["Admission Number"] || row["admissionNo"] || "";
        const name = row["Student Name"] || row["name"] || "";

        if (admissionNo && name) {
          studentsToImport.push({
            admissionNo,
            name,
            standard: importStandardId,
            section: "", // Will be set later or manually
            active: true,
          });
        }
      }

      if (studentsToImport.length === 0) {
        setError("No valid student data found in the file");
        return;
      }

      // Import students one by one
      let successCount = 0;
      const errors = [];

      for (const studentData of studentsToImport) {
        try {
          await post("/students", studentData);
          successCount++;
        } catch (err: any) {
          errors.push(`${studentData.name}: ${err.message}`);
        }
      }

      if (successCount > 0) {
        await loadData(); // Reload data
        setShowImportModal(false);
        setImportFile(null);
        setImportStandardId("");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        if (errors.length === 0) {
          setError(null);
        } else {
          setError(
            `Imported ${successCount} students successfully. Errors: ${errors.join(
              ", "
            )}`
          );
        }
      } else {
        setError(`Failed to import students: ${errors.join(", ")}`);
      }
    } catch (err: any) {
      console.error("Import failed:", err);
      setError("Failed to process import file");
    } finally {
      setImportLoading(false);
    }
  };

  if (showOnboarding) {
    return (
      <StudentOnboarding
        onComplete={() => {
          setShowOnboarding(false);
          loadData();
        }}
        onBack={() => setShowOnboarding(false)}
      />
    );
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Student Management
            </h1>
            <p className="text-gray-600">
              Manage student records and information
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowImportModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-2"
            >
              <Upload size={16} />
              Import
            </button>
            <button
              onClick={exportStudents}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2"
            >
              <Download size={16} />
              Export
            </button>
            <button
              onClick={() => setShowOnboarding(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus size={16} />
              Add Student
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

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center">
            <Users className="text-blue-600" size={24} />
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(students) ? students.length : 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center">
            <BookOpen className="text-green-600" size={24} />
            <div className="ml-4">
              <p className="text-sm text-gray-600">Standards</p>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(standards) ? standards.length : 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center">
            <Filter className="text-purple-600" size={24} />
            <div className="ml-4">
              <p className="text-sm text-gray-600">Filtered Results</p>
              <p className="text-2xl font-bold text-gray-900">
                {filteredStudents.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
              <input
                type="text"
                placeholder="Search by name or admission number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="md:w-48">
            <select
              value={selectedStandardId}
              onChange={(e) => setSelectedStandardId(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Standards</option>
              {standards.map((standard) => (
                <option key={standard._id} value={standard._id}>
                  {standard.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Admission No
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Standard
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Section
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedStudents.map((student) => (
                <tr
                  key={student._id || student.id}
                  className="hover:bg-gray-50"
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {student.admissionNo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.standard?.name || "N/A"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.section?.name || "N/A"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        student.active !== false
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {student.active !== false ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          setEditingStudent(student);
                          setShowEditModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => {
                          setStudentToDelete(student);
                          setShowDeleteModal(true);
                        }}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {(currentPage - 1) * studentsPerPage + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(
                      currentPage * studentsPerPage,
                      filteredStudents.length
                    )}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium">{filteredStudents.length}</span>{" "}
                  results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          currentPage === page
                            ? "z-10 bg-blue-50 border-blue-500 text-blue-600"
                            : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Import Students</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select Standard *
                </label>
                <select
                  value={importStandardId}
                  onChange={(e) => setImportStandardId(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded"
                >
                  <option value="">Choose Standard</option>
                  {standards.map((std) => (
                    <option key={std._id} value={std._id}>
                      {std.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Excel File *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="w-full p-2 border border-gray-300 rounded"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Required columns: "Admission Number", "Student Name"
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={downloadSampleExcel}
                  className="flex-1 bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 flex items-center justify-center gap-2"
                >
                  <FileDown size={16} />
                  Download Sample
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportFile(null);
                  setImportStandardId("");
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={processImportFile}
                disabled={!importFile || !importStandardId || importLoading}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {importLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Importing...
                  </>
                ) : (
                  <>
                    <FileUp size={16} />
                    Import
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Edit Student</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Admission Number
                </label>
                <input
                  type="text"
                  value={editingStudent.admissionNo}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      admissionNo: e.target.value,
                    })
                  }
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Student Name
                </label>
                <input
                  type="text"
                  value={editingStudent.name}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      name: e.target.value,
                    })
                  }
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingStudent(null);
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleEdit(editingStudent)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && studentToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Delete Student</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete{" "}
              <strong>{studentToDelete.name}</strong>? This action cannot be
              undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setStudentToDelete(null);
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(studentToDelete)}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;
