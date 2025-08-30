import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Plus,
  ChevronDown,
  ChevronUp,
  Check,
  User,
} from "lucide-react";
import { get, post } from "../api";
import { useAuth } from "../AuthContext";

interface Student {
  name: string;
  standard: string;
  section: string;
  admissionNo?: string;

  // Optional detailed fields
  nameInTamil?: string;
  fatherName?: string;
  fatherOccupation?: string;
  fatherEducation?: string;
  motherName?: string;
  motherOccupation?: string;
  motherEducation?: string;
  phoneNumber?: string;
  phoneNumberVerifyStatus?: "verified" | "not verified";
  dateOfBirth?: string;
  gender?: "M" | "F";
  dateOfJoining?: string;
  address?: string;
  pinCode?: string;
  bloodGroup?: "A+" | "A-" | "B+" | "B-" | "O+" | "O-" | "AB+" | "AB-";
  religion?: "hindu" | "christian" | "muslim" | "others";
  mediumOfInstruction?: "Tamil" | "English" | "Hindi";
  community?: "bc" | "sc" | "st" | "others" | "mbc";
  disability?: "yes" | "no";
  motherTongue?: string;
  emailAddress?: string;
  aadhaarNumber?: string;
  guardianName?: string;
  guardianOccupation?: string;
  emisId?: string;
  groupName?: string;
  groupCode?: string;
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

interface AcademicYear {
  _id: string;
  name: string;
  displayName: string;
  isCurrent: boolean;
}

interface SimpleStudentOnboardingProps {
  onComplete?: (student: any) => void;
  onBack?: () => void;
}

const SimpleStudentOnboarding: React.FC<SimpleStudentOnboardingProps> = ({
  onComplete,
  onBack,
}) => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [currentAcademicYear, setCurrentAcademicYear] =
    useState<AcademicYear | null>(null);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const [student, setStudent] = useState<Student>({
    name: "",
    standard: "",
    section: "",
    admissionNo: "",

    // Optional fields with defaults
    nameInTamil: "",
    fatherName: "",
    fatherOccupation: "",
    fatherEducation: "",
    motherName: "",
    motherOccupation: "",
    motherEducation: "",
    phoneNumber: "",
    phoneNumberVerifyStatus: "not verified",
    dateOfBirth: "",
    gender: "M",
    dateOfJoining: new Date().toISOString().split("T")[0],
    address: "",
    pinCode: "",
    bloodGroup: "A+",
    religion: "hindu",
    mediumOfInstruction: "English",
    community: "bc",
    disability: "no",
    motherTongue: "",
    emailAddress: "",
    aadhaarNumber: "",
    guardianName: "",
    guardianOccupation: "",
    emisId: "",
    groupName: "",
    groupCode: "",
  });

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [standardsRes, sectionsRes, academicYearsRes] = await Promise.all(
          [
            get<Standard[]>("/academic/standards"),
            get<Section[]>("/academic/sections"),
            get<AcademicYear[]>("/academic-years"),
          ]
        );

        setStandards(standardsRes || []);
        setSections(sectionsRes || []);
        setAcademicYears(academicYearsRes || []);

        // Set current academic year
        const current = (academicYearsRes || []).find(
          (year: AcademicYear) => year.isCurrent
        );
        if (current) {
          setCurrentAcademicYear(current);
        }
      } catch (err: any) {
        console.error("Failed to load data:", err);
        setError("Failed to load required data");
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
  };

  const validateMandatoryFields = () => {
    return student.name && student.standard && student.section;
  };

  const handleSubmit = async () => {
    if (!validateMandatoryFields()) {
      setError(
        "Please fill in all mandatory fields: Name, Class (Standard), and Section"
      );
      return;
    }

    if (!currentAcademicYear) {
      setError("No current academic year found. Please contact administrator.");
      return;
    }

    try {
      setLoading(true);

      // Prepare student data - only send filled fields
      const studentData: any = {
        // Mandatory fields
        name: student.name,
        standard: student.standard,
        section: student.section,
        academicYear: currentAcademicYear._id,
      };

      // Add optional fields only if they have values
      if (student.admissionNo) studentData.admissionNo = student.admissionNo;
      if (student.nameInTamil) studentData.nameInTamil = student.nameInTamil;
      if (student.fatherName) studentData.fatherName = student.fatherName;
      if (student.fatherOccupation)
        studentData.fatherOccupation = student.fatherOccupation;
      if (student.fatherEducation)
        studentData.fatherEducation = student.fatherEducation;
      if (student.motherName) studentData.motherName = student.motherName;
      if (student.motherOccupation)
        studentData.motherOccupation = student.motherOccupation;
      if (student.motherEducation)
        studentData.motherEducation = student.motherEducation;
      if (student.phoneNumber) studentData.phoneNumber = student.phoneNumber;
      if (student.phoneNumberVerifyStatus)
        studentData.phoneNumberVerifyStatus = student.phoneNumberVerifyStatus;
      if (student.dateOfBirth)
        studentData.dateOfBirth = student.dateOfBirth + "T00:00:00.000Z";
      if (student.gender) studentData.gender = student.gender;
      if (student.dateOfJoining)
        studentData.dateOfJoining = student.dateOfJoining + "T00:00:00.000Z";
      if (student.address) studentData.address = student.address;
      if (student.pinCode) studentData.pinCode = student.pinCode;
      if (student.bloodGroup) studentData.bloodGroup = student.bloodGroup;
      if (student.religion) studentData.religion = student.religion;
      if (student.mediumOfInstruction)
        studentData.mediumOfInstruction = student.mediumOfInstruction;
      if (student.community) studentData.community = student.community;
      if (student.disability) studentData.disability = student.disability;
      if (student.motherTongue) studentData.motherTongue = student.motherTongue;
      if (student.emailAddress) studentData.emailAddress = student.emailAddress;
      if (student.aadhaarNumber)
        studentData.aadhaarNumber = student.aadhaarNumber;
      if (student.guardianName) studentData.guardianName = student.guardianName;
      if (student.guardianOccupation)
        studentData.guardianOccupation = student.guardianOccupation;
      if (student.emisId) studentData.emisId = student.emisId;
      if (student.groupName) studentData.groupName = student.groupName;
      if (student.groupCode) studentData.groupCode = student.groupCode;

      console.log(
        "Sending student data:",
        JSON.stringify(studentData, null, 2)
      );

      const createdStudent = await post("/students", studentData);
      onComplete?.(createdStudent);
    } catch (err: any) {
      console.error("Failed to create student:", err);
      setError(err?.message || "Failed to create student");
    } finally {
      setLoading(false);
    }
  };

  const getSelectedStandardName = () => {
    const selectedStd = standards.find(
      (std) => (std._id || std.id) === student.standard
    );
    return selectedStd?.name || "";
  };

  const getSelectedSectionName = () => {
    const selectedSec = availableSections.find(
      (sec) => (sec._id || sec.id) === student.section
    );
    return selectedSec?.name || "";
  };

  if (loading && standards.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft size={20} />
              Back to Student Management
            </button>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="p-3 bg-blue-600 rounded-full">
                <User size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Quick Student Onboarding
                </h1>
                <p className="text-gray-600">
                  Just 4 mandatory fields to get started - add more details
                  anytime
                </p>
              </div>
            </div>
            {currentAcademicYear && (
              <div className="inline-block px-4 py-2 bg-blue-100 text-blue-800 rounded-lg">
                Academic Year: {currentAcademicYear.displayName}
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Main Form */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          {/* Mandatory Fields Section */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <h2 className="text-lg font-semibold text-gray-900">
                Mandatory Information
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Student Name *
                </label>
                <input
                  type="text"
                  value={student.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter student's full name"
                  required
                />
              </div>

              {/* Standard */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Class (Standard) *
                </label>
                <select
                  value={student.standard}
                  onChange={(e) =>
                    handleInputChange("standard", e.target.value)
                  }
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Class</option>
                  {standards.map((std) => (
                    <option key={std._id || std.id} value={std._id || std.id}>
                      {std.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Section *
                </label>
                <select
                  value={student.section}
                  onChange={(e) => handleInputChange("section", e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={!student.standard}
                  required
                >
                  <option value="">
                    {student.standard
                      ? "Select Section"
                      : "First select a class"}
                  </option>
                  {availableSections.map((section) => (
                    <option
                      key={section._id || section.id}
                      value={section._id || section.id}
                    >
                      {section.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Admission Number (Optional but shown in main section) */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admission Number (Optional - will be auto-generated if empty)
                </label>
                <input
                  type="text"
                  value={student.admissionNo || ""}
                  onChange={(e) =>
                    handleInputChange("admissionNo", e.target.value)
                  }
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Leave empty for auto-generation"
                />
              </div>
            </div>

            {/* Summary Preview */}
            {validateMandatoryFields() && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <h3 className="font-medium text-green-800 mb-2">
                  Ready to Create:
                </h3>
                <p className="text-green-700">
                  <span className="font-medium">{student.name}</span> will be
                  enrolled in{" "}
                  <span className="font-medium">
                    {getSelectedStandardName()}
                  </span>{" "}
                  -{" "}
                  <span className="font-medium">
                    {getSelectedSectionName()}
                  </span>{" "}
                  for{" "}
                  <span className="font-medium">
                    {currentAcademicYear?.name}
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* More Details Toggle */}
          <div className="p-6 border-b border-gray-200">
            <button
              onClick={() => setShowMoreDetails(!showMoreDetails)}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
            >
              {showMoreDetails ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
              {showMoreDetails ? "Hide" : "Add"} More Details (Optional)
            </button>
          </div>

          {/* Optional Details Section */}
          {showMoreDetails && (
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Additional Information (Optional)
                </h2>
                <span className="text-sm text-gray-500">
                  Can be filled later
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Personal Information */}
                <div>
                  <h3 className="font-medium text-gray-800 mb-3">
                    Personal Details
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name in Tamil
                      </label>
                      <input
                        type="text"
                        value={student.nameInTamil || ""}
                        onChange={(e) =>
                          handleInputChange("nameInTamil", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={student.dateOfBirth || ""}
                        onChange={(e) =>
                          handleInputChange("dateOfBirth", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Gender
                      </label>
                      <select
                        value={student.gender || "M"}
                        onChange={(e) =>
                          handleInputChange("gender", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={student.phoneNumber || ""}
                        onChange={(e) =>
                          handleInputChange("phoneNumber", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Family Information */}
                <div>
                  <h3 className="font-medium text-gray-800 mb-3">
                    Family Details
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Father Name
                      </label>
                      <input
                        type="text"
                        value={student.fatherName || ""}
                        onChange={(e) =>
                          handleInputChange("fatherName", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Mother Name
                      </label>
                      <input
                        type="text"
                        value={student.motherName || ""}
                        onChange={(e) =>
                          handleInputChange("motherName", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Address
                      </label>
                      <textarea
                        value={student.address || ""}
                        onChange={(e) =>
                          handleInputChange("address", e.target.value)
                        }
                        rows={3}
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={student.emailAddress || ""}
                        onChange={(e) =>
                          handleInputChange("emailAddress", e.target.value)
                        }
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="p-6">
            <div className="flex gap-4 justify-between">
              <button
                onClick={() => setShowMoreDetails(!showMoreDetails)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                {showMoreDetails ? "Quick Mode" : "Detailed Mode"}
              </button>

              <div className="flex gap-3">
                <button
                  onClick={onBack}
                  className="px-6 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg"
                >
                  Cancel
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={!validateMandatoryFields() || loading}
                  className="flex items-center gap-2 px-8 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Create Student
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Next Steps Info */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium text-blue-800 mb-2">What happens next?</h3>
          <ul className="text-blue-700 text-sm space-y-1">
            <li>
              • Student will be enrolled in the current academic year (
              {currentAcademicYear?.name})
            </li>
            <li>
              • You can add more details anytime from the student management
              page
            </li>
            <li>
              • Set up fee structure and transport details in the respective
              sections
            </li>
            <li>
              • Academic progression will be tracked year by year automatically
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SimpleStudentOnboarding;
