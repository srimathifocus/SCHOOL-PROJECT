import React, { useState, useEffect } from "react";
import { ArrowLeft, Plus, Check, AlertCircle, CheckCircle } from "lucide-react";
import { get, post } from "../api";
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

interface StudentOnboardingProps {
  onComplete?: () => void;
  onBack?: () => void;
}

const StudentOnboarding: React.FC<StudentOnboardingProps> = ({
  onComplete,
  onBack,
}) => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [sections, setSections] = useState<Section[]>([]);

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
      setSuccess(null);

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

      // Enhanced error handling
      let errorMessage = "Failed to create student";

      if (err.message) {
        errorMessage = err.message;
      } else if (err.details) {
        console.error("Validation details:", err.details);
        errorMessage = "Validation failed. Please check the form data.";
      }

      setError(errorMessage);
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
            Add New Student
          </h1>
          <p className="text-gray-600">
            Enter student details to add them to the system
          </p>
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-600 p-4 rounded-lg mb-6 flex items-center gap-2">
          <CheckCircle size={20} />
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mb-6 flex items-center gap-2">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* Form Content */}
      <div className="max-w-2xl mx-auto">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold mb-4">Student Information</h2>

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
                onChange={(e) => handleInputChange("standard", e.target.value)}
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
    </div>
  );
};

export default StudentOnboarding;
