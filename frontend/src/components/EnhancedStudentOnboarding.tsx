import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Plus,
  Check,
  Upload,
  Download,
  FileText,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { get, post, uploadFile } from "../api";
import { useAuth } from "../AuthContext";

interface Student {
  // Required fields only
  admissionNo: string;
  name: string;
  standard: string;
  section: string;
}

interface Standard {
  _id: string;
  id?: string;
  name: string;
}

interface Section {
  _id: string;
  id?: string;
  name: string;
  standard?: { _id: string; id?: string };
  standardId?: string;
}

interface ImportResult {
  success: boolean;
  message: string;
  imported: number;
  skipped: number;
  errors: string[];
  students: any[];
}

interface EnhancedStudentOnboardingProps {
  onComplete?: () => void;
  onBack?: () => void;
}

const EnhancedStudentOnboarding: React.FC<EnhancedStudentOnboardingProps> = ({
  onComplete,
  onBack,
}) => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [activeTab, setActiveTab] = useState<"manual" | "import">("manual");

  // File upload related states
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [student, setStudent] = useState<Student>({
    admissionNo: "",
    name: "",
    standard: "",
    section: "",
  });

  // Load standards and sections
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [standardsRes, sectionsRes] = await Promise.all([
          get<Standard[]>("/academic/standards"),
          get<Section[]>("/academic/sections"),
        ]);

        // Filter standards to only include I, II, III, IV, V, LKG, UKG
        const allowedStandards = ["I", "II", "III", "IV", "V", "LKG", "UKG"];
        const filteredStandards = (standardsRes || []).filter((std) =>
          allowedStandards.includes(std.name.toUpperCase())
        );

        setStandards(filteredStandards);
        setSections(sectionsRes || []);
      } catch (err: any) {
        console.error("Failed to load academic data:", err);
        setError("Failed to load class and section data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Get sections for selected standard
  const availableSections = sections.filter((section) => {
    const standardId =
      section.standard?._id || section.standard?.id || section.standardId;
    return standardId === student.standard;
  });

  const handleInputChange = (field: keyof Student, value: string) => {
    setStudent((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Reset section when standard changes
    if (field === "standard") {
      setStudent((prev) => ({
        ...prev,
        section: "",
      }));
    }

    // Clear previous messages
    setError(null);
    setSuccess(null);
  };

  const validateForm = () => {
    return (
      student.admissionNo && student.name && student.standard && student.section
    );
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      setError("Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Prepare simplified student data
      const studentData = {
        admissionNo: student.admissionNo.trim(),
        name: student.name.trim(),
        standard: student.standard,
        section: student.section,
      };

      console.log(
        "Sending student data:",
        JSON.stringify(studentData, null, 2)
      );

      const response = await post("/students", studentData);
      console.log("Student created successfully:", response);

      setSuccess("Student added successfully!");

      // Reset form
      setStudent({
        admissionNo: "",
        name: "",
        standard: "",
        section: "",
      });

      // Call completion callback after a short delay
      setTimeout(() => {
        onComplete?.();
      }, 1500);
    } catch (err: any) {
      console.error("Failed to create student:", err);

      const errorMessage = err?.message || "Failed to create student";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];

      if (validTypes.includes(file.type)) {
        setUploadFile(file);
        setError(null);
      } else {
        setError("Please select a valid Excel file (.xlsx or .xls)");
        setUploadFile(null);
      }
    }
  };

  // Handle file import
  const handleImport = async () => {
    if (!uploadFile) {
      setError("Please select a file to import");
      return;
    }

    try {
      setImportLoading(true);
      setError(null);
      setImportResult(null);

      const result = await uploadFile<ImportResult>(
        "/students/import",
        uploadFile
      );

      setImportResult(result);
      setUploadFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      if (result.success && result.imported > 0) {
        setSuccess(`Successfully imported ${result.imported} students!`);
      }
    } catch (err: any) {
      console.error("Import failed:", err);
      setError(err.message || "Failed to import students");
    } finally {
      setImportLoading(false);
    }
  };

  // Download template
  const downloadTemplate = async () => {
    try {
      const response = await fetch(
        `${
          import.meta.env?.VITE_API_BASE || "http://localhost:5000/api"
        }/students/export?template=true`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to download template");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = "student_import_template.xlsx";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setSuccess("Template downloaded successfully!");
    } catch (err: any) {
      console.error("Failed to download template:", err);
      setError("Failed to download template");
    }
  };

  // Export students
  const exportStudents = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${
          import.meta.env?.VITE_API_BASE || "http://localhost:5000/api"
        }/students/export`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to export students");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `students_export_${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setSuccess("Students exported successfully!");
    } catch (err: any) {
      console.error("Failed to export students:", err);
      setError("Failed to export students");
    } finally {
      setLoading(false);
    }
  };

  if (loading && standards.length === 0) {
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
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
          >
            <ArrowLeft size={20} />
            Back to Student Management
          </button>
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Student Onboarding
          </h1>
          <p className="text-gray-600">
            Add students individually or import from Excel file
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-4xl mx-auto mb-6">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab("manual")}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "manual"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Manual Entry
          </button>
          <button
            onClick={() => setActiveTab("import")}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "import"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Bulk Import
          </button>
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="max-w-4xl mx-auto mb-6">
          <div className="bg-green-50 border border-green-200 text-green-600 p-4 rounded-lg flex items-center gap-2">
            <CheckCircle size={20} />
            {success}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="max-w-4xl mx-auto mb-6">
          <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg flex items-center gap-2">
            <AlertCircle size={20} />
            {error}
          </div>
        </div>
      )}

      {/* Manual Entry Tab */}
      {activeTab === "manual" && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Student Information</h2>
              <button
                onClick={exportStudents}
                disabled={loading}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 border border-blue-600 rounded hover:bg-blue-50 disabled:opacity-50"
              >
                <Download size={16} />
                Export All Students
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Admission Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Admission Number *
                </label>
                <input
                  type="text"
                  value={student.admissionNo}
                  onChange={(e) =>
                    handleInputChange("admissionNo", e.target.value)
                  }
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Student Name *
                </label>
                <input
                  type="text"
                  value={student.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Standard */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Standard *
                </label>
                <select
                  value={student.standard}
                  onChange={(e) =>
                    handleInputChange("standard", e.target.value)
                  }
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Standard</option>
                  {standards.map((std) => (
                    <option key={std._id || std.id} value={std._id || std.id}>
                      {std.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Section *
                </label>
                <select
                  value={student.section}
                  onChange={(e) => handleInputChange("section", e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  disabled={!student.standard}
                >
                  <option value="">Select Section</option>
                  {availableSections.map((sec) => (
                    <option key={sec._id || sec.id} value={sec._id || sec.id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
                {!student.standard && (
                  <p className="text-sm text-gray-500 mt-1">
                    Please select a standard first
                  </p>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end mt-6">
              <button
                onClick={handleSubmit}
                disabled={loading || !validateForm()}
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Adding Student...
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Add Student
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Tab */}
      {activeTab === "import" && (
        <div className="max-w-4xl mx-auto">
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h2 className="text-lg font-semibold mb-4">Bulk Import Students</h2>

            {/* Step 1: Download Template */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                <FileText size={18} />
                Step 1: Download Template
              </h3>
              <p className="text-blue-700 text-sm mb-3">
                Download the Excel template with the correct format for
                importing students.
              </p>
              <button
                onClick={downloadTemplate}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2"
              >
                <Download size={16} />
                Download Template
              </button>
            </div>

            {/* Step 2: Upload File */}
            <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                <Upload size={18} />
                Step 2: Upload Completed File
              </h3>
              <p className="text-gray-600 text-sm mb-3">
                Fill in the template and upload the Excel file to import
                students.
              </p>

              <div className="flex items-center gap-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />

                <button
                  onClick={handleImport}
                  disabled={!uploadFile || importLoading}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {importLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      Import Students
                    </>
                  )}
                </button>
              </div>

              {uploadFile && (
                <p className="text-sm text-gray-600 mt-2">
                  Selected: {uploadFile.name} (
                  {(uploadFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>

            {/* Import Result */}
            {importResult && (
              <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                  <CheckCircle size={18} />
                  Import Results
                </h3>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-green-100 p-3 rounded">
                    <div className="text-green-800 font-semibold">
                      Successfully Imported
                    </div>
                    <div className="text-2xl font-bold text-green-900">
                      {importResult.imported}
                    </div>
                  </div>
                  <div className="bg-yellow-100 p-3 rounded">
                    <div className="text-yellow-800 font-semibold">Skipped</div>
                    <div className="text-2xl font-bold text-yellow-900">
                      {importResult.skipped}
                    </div>
                  </div>
                </div>

                {importResult.errors && importResult.errors.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-medium text-red-800 mb-2">
                      Errors/Warnings:
                    </h4>
                    <ul className="text-sm text-red-700 space-y-1">
                      {importResult.errors.map((error, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-red-500">•</span>
                          {error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {importResult.students && importResult.students.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-medium text-green-800 mb-2">
                      Sample Imported Students:
                    </h4>
                    <ul className="text-sm text-green-700 space-y-1">
                      {importResult.students
                        .slice(0, 3)
                        .map((student, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <span className="text-green-500">✓</span>
                            {student.name} ({student.admissionNo})
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Instructions */}
            <div className="text-sm text-gray-600 space-y-2">
              <h4 className="font-medium text-gray-800">Instructions:</h4>
              <ul className="space-y-1 pl-4">
                <li>
                  • Download the template file and fill in student information
                </li>
                <li>
                  • Required fields: Admission Number, Student Name, Standard,
                  Section
                </li>
                <li>• Standard must be one of: LKG, UKG, I, II, III, IV, V</li>
                <li>
                  • Section must exist in the system for the selected standard
                </li>
                <li>• Admission numbers must be unique</li>
                <li>• Save the file as Excel format (.xlsx or .xls)</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedStudentOnboarding;
