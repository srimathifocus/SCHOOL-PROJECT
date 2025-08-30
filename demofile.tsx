import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  FileText,
  Filter,
  UserPlus,
  Download,
  Upload,
  Users,
  UserCheck,
  UserX,
  BookOpen,
  Grid3X3,
} from "lucide-react";
import { get, post, put, del } from "../api";

// Standard definitions with Roman numerals
const STANDARD_DEFINITIONS = [
  { id: "lkg", name: "LKG", displayName: "Lower Kindergarten" },
  { id: "ukg", name: "UKG", displayName: "Upper Kindergarten" },
  { id: "1", name: "I", displayName: "Class I" },
  { id: "2", name: "II", displayName: "Class II" },
  { id: "3", name: "III", displayName: "Class III" },
  { id: "4", name: "IV", displayName: "Class IV" },
  { id: "5", name: "V", displayName: "Class V" },
  { id: "6", name: "VI", displayName: "Class VI" },
  { id: "7", name: "VII", displayName: "Class VII" },
  { id: "8", name: "VIII", displayName: "Class VIII" },
  { id: "9", name: "IX", displayName: "Class IX" },
  { id: "10", name: "X", displayName: "Class X" },
  { id: "11", name: "XI", displayName: "Class XI" },
  { id: "12", name: "XII", displayName: "Class XII" },
];

const SECTION_DEFINITIONS = ["A", "B", "C", "D", "E"];

interface Student {
  _id?: string;
  id?: string;
  admissionNo: string;
  name: string;
  standard?: string;
  standardId?: string;
  section?: string;
  sectionId?: string;
  gender?: string;
  fatherName?: string;
  rollNo?: string;
  active?: boolean;
}

interface StandardSectionData {
  standardId: string;
  standardName: string;
  sections: {
    sectionId: string;
    sectionName: string;
    totalStudents: number;
    activeStudents: number;
  }[];
}

type StudentManagementProps = { onStartOnboarding?: () => void };

const StudentManagement: React.FC<StudentManagementProps> = ({
  onStartOnboarding,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStandard, setSelectedStandard] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [showUnassigned, setShowUnassigned] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [payStudent, setPayStudent] = useState<Student | null>(null);

  const [standards, setStandards] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [feeReport, setFeeReport] = useState<any>(null);
  const [feeMap, setFeeMap] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Statistics
  const stats = useMemo(() => {
    const total = students.length;
    const active = students.filter((s) => s.active !== false).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [students]);

  // Standard-Section data structure
  const standardSectionData = useMemo((): StandardSectionData[] => {
    const data: { [key: string]: StandardSectionData } = {};

    // Initialize with all standards
    STANDARD_DEFINITIONS.forEach((std) => {
      data[std.id] = {
        standardId: std.id,
        standardName: std.name,
        sections: [],
      };
    });

    // Count students by standard and section
    students.forEach((student) => {
      const stdId = student.standard || student.standardId;
      const secId = student.section || student.sectionId;

      if (!stdId || !data[stdId]) return;

      let sectionData = data[stdId].sections.find((s) => s.sectionId === secId);
      if (!sectionData && secId) {
        const sectionName =
          SECTION_DEFINITIONS.find((s) => s === secId) || secId;
        sectionData = {
          sectionId: secId,
          sectionName,
          totalStudents: 0,
          activeStudents: 0,
        };
        data[stdId].sections.push(sectionData);
      }

      if (sectionData) {
        sectionData.totalStudents++;
        if (student.active !== false) {
          sectionData.activeStudents++;
        }
      }
    });

    return Object.values(data).filter((std) => std.sections.length > 0);
  }, [students]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const stds = await get<any[]>("/academic/standards");
        const secs = await get<any[]>("/academic/sections");
        if (!mounted) return;
        setStandards(stds || []);
        setSections(secs || []);
      } catch (e: any) {
        setError(e?.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await get<Student[]>(
          `/students${selectedStandard ? `?standard=${selectedStandard}` : ""}${
            selectedSection ? `&section=${selectedSection}` : ""
          }`
        );
        if (!mounted) return;
        setStudents(list || []);
      } catch (e) {
        // ignore for now
      }
    })();
    return () => {
      mounted = false;
    };
  }, [selectedStandard, selectedSection]);

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        const name = (student.name || "").toLowerCase();
        const adm = (student.admissionNo || "").toLowerCase();
        const matchesSearch =
          name.includes(searchTerm.toLowerCase()) ||
          adm.includes(searchTerm.toLowerCase());

        const matchesStandard =
          !selectedStandard ||
          student.standard === selectedStandard ||
          student.standardId === selectedStandard;
        const matchesSection =
          !selectedSection ||
          student.section === selectedSection ||
          student.sectionId === selectedSection;
        return matchesSearch && matchesStandard && matchesSection;
      }),
    [students, searchTerm, selectedStandard, selectedSection]
  );

  // Helper functions
  const getStandardName = (id: string) => {
    const std = STANDARD_DEFINITIONS.find((s) => s.id === id);
    return std ? std.name : id;
  };

  const handleExportStudents = async () => {
    try {
      const response = await fetch("/api/students/export", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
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
      } else {
        alert("Failed to export students");
      }
    } catch (error) {
      console.error("Export error:", error);
      alert("Failed to export students");
    }
  };

  const handleImportStudents = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    try {
      const result = await post("/students/import", formData);
      alert(`Successfully imported ${result.count} students`);
      // Refresh students list
      const list = await get<Student[]>("/students");
      setStudents(list || []);
      setShowImportModal(false);
    } catch (error: any) {
      alert(error.message || "Failed to import students");
    }
  };

  const handleCreateStandardAndSection = async (
    standardId: string,
    sectionName: string
  ) => {
    try {
      // Create/ensure standard exists
      const standardDef = STANDARD_DEFINITIONS.find((s) => s.id === standardId);
      if (!standardDef) return;

      // Create section for the standard
      await post("/academic/sections", {
        name: sectionName,
        standard: standardId,
      });

      // Refresh sections
      const secs = await get<any[]>("/academic/sections");
      setSections(secs || []);

      alert(`Section ${sectionName} created for ${standardDef.name}`);
    } catch (error: any) {
      alert(error.message || "Failed to create section");
    }
  };

  const AddStudentForm = () => {
    const [admissionNo, setAdmissionNo] = useState(
      () => `S-${Date.now().toString().slice(-6)}`
    );
    const [rollNo, setRollNo] = useState("");
    const [name, setName] = useState("");
    const [fatherName, setFatherName] = useState("");
    const [gender, setGender] = useState("");
    const [standard, setStandard] = useState("");
    const [section, setSection] = useState("");

    const availableStandards = STANDARD_DEFINITIONS;
    const availableSections = standard ? SECTION_DEFINITIONS : [];

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const missing: string[] = [];
      if (!admissionNo) missing.push("Admission No");
      if (!name) missing.push("Name");
      if (!standard) missing.push("Standard");
      if (!section) missing.push("Section");

      if (missing.length) {
        alert(`Please fill: ${missing.join(", ")}`);
        return;
      }

      try {
        const newStudent: Partial<Student> = {
          admissionNo,
          name,
          standard,
          section,
          rollNo: rollNo || undefined,
          fatherName: fatherName || undefined,
          gender: gender || undefined,
          active: true,
        };

        const createdStudent = await post<Student>("/students", newStudent);
        setStudents([...students, createdStudent]);
        setShowAddForm(false);
      } catch (e: any) {
        const details = e?.details
          ? `\nDetails: ${JSON.stringify(e.details)}`
          : "";
        alert((e?.message || "Failed to create student") + details);
      }
    };
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-900">
              Add New Student
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="text-gray-500 hover:text-gray-700 text-xl"
            >
              ×
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Admission No *"
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                required
              />
              <input
                type="text"
                placeholder="Roll No (Optional)"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              />
              <input
                type="text"
                placeholder="Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm md:col-span-2"
                required
              />
              <input
                type="text"
                placeholder="Father's Name (Optional)"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              />
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="">Gender (Optional)</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
              <select
                value={standard}
                onChange={(e) => setStandard(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                required
              >
                <option value="">Select Standard *</option>
                {availableStandards.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} - {s.displayName}
                  </option>
                ))}
              </select>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                required
                disabled={!standard}
              >
                <option value="">Select Section *</option>
                {availableSections.map((s) => (
                  <option key={s} value={s}>
                    Section {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Add Student
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Import Modal Component
  const ImportModal = () => {
    const [dragActive, setDragActive] = useState(false);

    const handleFile = (file: File) => {
      if (
        file &&
        (file.type.includes("spreadsheet") ||
          file.type.includes("excel") ||
          file.name.endsWith(".xlsx") ||
          file.name.endsWith(".csv"))
      ) {
        handleImportStudents(file);
      } else {
        alert("Please select an Excel (.xlsx) or CSV file");
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-900">
              Import Students
            </h3>
            <button
              onClick={() => setShowImportModal(false)}
              className="text-gray-500 hover:text-gray-700 text-xl"
            >
              ×
            </button>
          </div>

          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center ${
              dragActive ? "border-blue-400 bg-blue-50" : "border-gray-300"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files[0];
              if (file) handleFile(file);
            }}
          >
            <Upload className="mx-auto mb-4 text-gray-400" size={48} />
            <p className="text-gray-600 mb-4">
              Drag and drop your Excel file here, or click to browse
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Select File
            </button>
          </div>

          <div className="mt-4 text-sm text-gray-600">
            <p className="font-semibold mb-2">Required columns:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>admissionNo (required)</li>
              <li>name (required)</li>
              <li>
                standard (required - use: LKG, UKG, I, II, III, IV, V, VI, VII,
                VIII, IX, X, XI, XII)
              </li>
              <li>section (required - use: A, B, C, D, E)</li>
              <li>rollNo (optional)</li>
              <li>fatherName (optional)</li>
              <li>gender (optional - use: M, F)</li>
            </ul>
          </div>
        </div>
      </div>
    );
  };

  const EditStudentForm: React.FC<{ student: Student }> = ({ student }) => {
    const sid = student._id || student.id;
    const [rollNo, setRollNo] = useState(String(student.rollNo || ""));
    const [name, setName] = useState(student.name || "");
    const [fatherName, setFatherName] = useState(student.fatherName || "");
    const [gender, setGender] = useState(student.gender || "");
    const [address, setAddress] = useState(student.address || "");
    const initialStd =
      (student.standard && (student.standard._id || student.standard.id)) ||
      student.standardId ||
      student.standard ||
      "";
    const initialSec =
      (student.section && (student.section._id || student.section.id)) ||
      student.sectionId ||
      student.section ||
      "";
    const [standard, setStandard] = useState(initialStd);
    const [section, setSection] = useState(initialSec);
    const [feeStructure, setFeeStructure] = useState<any | null>(null);
    const [feeComponents, setFeeComponents] = useState<
      { key: string; enabled?: boolean; customAmount?: number }[]
    >(student.feeComponents || []);

    useEffect(() => {
      let mounted = true;
      (async () => {
        try {
          if (!standard) {
            setFeeStructure(null);
            return;
          }
          const fs = await get<any>(`/fees/structure?standard=${standard}`);
          if (!mounted) return;
          setFeeStructure(fs || null);
        } catch {
          if (!mounted) return;
          setFeeStructure(null);
        }
      })();
      return () => {
        mounted = false;
      };
    }, [standard]);

    const formSections = useMemo(
      () =>
        standard
          ? sections.filter((s) => {
              const stdId =
                typeof s.standard === "object"
                  ? s.standard?._id || s.standard?.id
                  : s.standard;
              return stdId === standard || s.standardId === standard;
            })
          : [],
      [standard, sections]
    );

    useEffect(() => {
      // Ensure section stays valid when standard changes
      if (standard && formSections.length > 0) {
        const exists = formSections.some((s) => (s._id || s.id) === section);
        if (!exists) setSection(formSections[0]._id || formSections[0].id);
      }
    }, [standard, formSections, section]);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const missing: string[] = [];
      if (!rollNo) missing.push("Roll No");
      if (!name) missing.push("Name");
      if (!gender) missing.push("Gender");
      if (!standard) missing.push("Standard");
      if (!section) missing.push("Section");
      if (missing.length) {
        alert(`Please fill: ${missing.join(", ")}`);
        return;
      }
      try {
        const payload = {
          rollNo,
          name,
          fatherName,
          address,
          gender,
          standard,
          section,
          feeComponents, // include per-student optional settings
        };
        const updated = await put<any>(`/students/${sid}`, payload);
        setStudents(
          students.map((s) => ((s._id || s.id) === sid ? updated : s))
        );
        setEditingStudent(null);
      } catch (e: any) {
        const details = e?.details
          ? `\nDetails: ${JSON.stringify(e.details)}`
          : "";
        alert((e?.message || "Failed to update student") + details);
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
          <div className="flex justify-between items-center mb-6">
            <h3
              style={{
                fontFamily:
                  'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                fontWeight: 600,
                color: "rgb(25, 40, 57)",
                fontSize: "18px",
                lineHeight: "22px",
              }}
            >
              Edit Student
            </h3>
            <button
              onClick={() => setEditingStudent(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Admission No"
                value={student.admissionNo || ""}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-gray-100"
              />
              <input
                type="text"
                placeholder="Roll No"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              />
              <input
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm md:col-span-2"
              />
              <input
                type="text"
                placeholder="Father's Name"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              />
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="">Gender</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
              <textarea
                placeholder="Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm md:col-span-2"
                rows={3}
              ></textarea>
              <select
                value={standard}
                onChange={(e) => setStandard(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="">Select Standard</option>
                {standards.map((s) => (
                  <option key={s._id || s.id} value={s._id || s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="">Select Section</option>
                {formSections.map((s) => (
                  <option key={s._id || s.id} value={s._id || s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Fee Components */}
            {feeStructure && (
              <div className="mt-2 border-t pt-3">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">
                  Fee Components
                </h4>
                <div className="space-y-2">
                  {(feeStructure.fees || []).map((f: any) => {
                    const key = f.key || (f.name || "").toLowerCase();
                    const idx = feeComponents.findIndex((x) => x.key === key);
                    const comp =
                      idx >= 0
                        ? feeComponents[idx]
                        : { key, enabled: !f.optional };
                    const isOptional = !!f.optional;
                    return (
                      <div
                        key={key}
                        className="flex items-center gap-4 text-sm"
                      >
                        <div className="w-40">
                          <span className="text-gray-800">
                            {f.name} {isOptional ? "(optional)" : "(mandatory)"}
                          </span>
                        </div>
                        {isOptional ? (
                          <>
                            <label className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={!!comp.enabled}
                                onChange={(e) => {
                                  const copy = [...feeComponents];
                                  if (idx >= 0)
                                    copy[idx] = {
                                      ...comp,
                                      enabled: e.target.checked,
                                    };
                                  else
                                    copy.push({
                                      key,
                                      enabled: e.target.checked,
                                    });
                                  setFeeComponents(copy);
                                }}
                              />
                              <span>Enabled</span>
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              placeholder={`Default ₹${f.amount}`}
                              value={
                                typeof comp.customAmount === "number"
                                  ? comp.customAmount
                                  : ""
                              }
                              onChange={(e) => {
                                const val =
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value);
                                const copy = [...feeComponents];
                                if (idx >= 0)
                                  copy[idx] = { ...comp, customAmount: val };
                                else
                                  copy.push({
                                    key,
                                    enabled: true,
                                    customAmount: val,
                                  });
                                setFeeComponents(copy);
                              }}
                              className="px-3 py-2 border border-gray-300 rounded text-sm w-48"
                            />
                          </>
                        ) : (
                          <span className="text-gray-600">Always applied</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-700">{error}</div>;

  const CollectPaymentModal: React.FC<{
    student: any;
    onClose: () => void;
    onSuccess?: () => void;
  }> = ({ student, onClose, onSuccess }) => {
    const sid = student._id || student.id;
    const [ledger, setLedger] = useState<any | null>(null);
    const [amount, setAmount] = useState<string>("");
    const [remarks, setRemarks] = useState("");
    const [allocs, setAllocs] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    useEffect(() => {
      let mounted = true;
      (async () => {
        try {
          const led = await get<any>(`/fees/ledger/${sid}`);
          if (!mounted) return;
          setLedger(led);
          const init: Record<string, number> = {};
          (led?.components || []).forEach((c: any) => (init[c.key] = 0));
          setAllocs(init);
        } catch (e: any) {
          setErr(e?.message || "Failed to load ledger");
        } finally {
          setLoading(false);
        }
      })();
      return () => {
        mounted = false;
      };
    }, [sid]);

    const autoAllocate = () => {
      if (!ledger) return;
      let remaining = Number(amount || 0);
      const next: Record<string, number> = {};
      for (const c of ledger.components || []) {
        const take = Math.min(remaining, Math.max(c.balance || 0, 0));
        next[c.key] = take;
        remaining -= take;
        if (remaining <= 0) break;
      }
      const out: Record<string, number> = {};
      for (const c of ledger.components || []) out[c.key] = next[c.key] || 0;
      setAllocs(out);
    };

    const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const amt = Number(amount);
        const allocations = Object.entries(allocs)
          .filter(([_, v]) => Number(v) > 0)
          .map(([key, v]) => ({ key, amount: Number(v) }));
        await post(`/fees/collect`, {
          studentId: sid,
          amount: amt,
          remarks,
          allocations,
        });
        onClose();
        onSuccess?.();
      } catch (e: any) {
        alert(e?.message || "Payment failed");
      }
    };

    if (loading)
      return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded">Loading...</div>
        </div>
      );
    if (err)
      return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded text-red-700">{err}</div>
        </div>
      );

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              Collect Payment - {student.name}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(ledger?.components || []).map((c: any) => (
                <div key={c.key} className="border rounded p-3">
                  <div className="text-sm font-medium">{c.name || c.key}</div>
                  <div className="text-xs text-gray-600">
                    Total: ₹{c.total?.toLocaleString()}
                  </div>
                  <div className="text-xs text-green-700">
                    Paid: ₹{c.paid?.toLocaleString()}
                  </div>
                  <div className="text-xs text-red-600">
                    Balance: ₹{c.balance?.toLocaleString()}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={allocs[c.key] ?? 0}
                    onChange={(e) =>
                      setAllocs({
                        ...allocs,
                        [c.key]: Number(e.target.value || 0),
                      })
                    }
                    className="mt-2 w-full px-2 py-1 border rounded text-sm"
                    placeholder="Allocate"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Total amount"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="button"
                onClick={autoAllocate}
                className="px-3 py-2 border rounded text-sm"
              >
                Auto allocate
              </button>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Remarks"
                className="flex-1 px-3 py-2 border rounded text-sm"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                Collect
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="mb-4 text-sm text-gray-500">
            <span className="hover:underline">Student</span> /{" "}
            <span className="font-medium text-gray-800">Add New</span>
          </div>
          <h2
            style={{
              fontFamily:
                'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
              fontWeight: 600,
              color: "rgb(25, 40, 57)",
              fontSize: "20px",
              lineHeight: "24px",
            }}
          >
            Student Management
          </h2>
          <p
            style={{
              fontFamily: "sans-serif",
              fontWeight: 400,
              color: "rgb(0, 0, 0)",
              fontSize: "12px",
              lineHeight: "normal",
            }}
          >
            Manage student records and assignments
          </p>
        </div>
        <button
          onClick={() =>
            onStartOnboarding ? onStartOnboarding() : setShowAddForm(true)
          }
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <UserPlus size={16} />
          <span className="font-medium text-sm">Add Student</span>
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <select
              value={selectedStandard}
              onChange={(e) => {
                setSelectedStandard(e.target.value);
                setSelectedSection("");
                setShowUnassigned(false);
              }}
              className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="">All Standards</option>
              {standards.map((standard) => (
                <option
                  key={standard._id || standard.id}
                  value={standard._id || standard.id}
                >
                  {standard.name}
                </option>
              ))}
            </select>

            {selectedStandard && (
              <select
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setShowUnassigned(false);
                }}
                className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="">All Sections</option>
                {availableSections.map((section) => (
                  <option
                    key={section._id || section.id}
                    value={section._id || section.id}
                  >
                    Section {section.name}
                  </option>
                ))}
              </select>
            )}

            <label className="flex items-center space-x-2 text-sm">
              <input
                type="checkbox"
                checked={showUnassigned}
                onChange={(e) => setShowUnassigned(e.target.checked)}
              />
              <span>Show unassigned</span>
            </label>

            <button className="flex items-center space-x-2 text-sm border px-3 py-2 rounded">
              <Filter size={14} />
              <span>More Filters</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Admission No
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Name
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Standard
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Section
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
                    No students
                  </td>
                </tr>
              )}
              {filteredStudents.map((student, idx) => (
                <tr key={idx} className="border-t border-gray-200">
                  <td className="p-4 text-sm text-gray-900">
                    {student.admissionNo || "-"}
                  </td>
                  <td className="p-4 text-sm font-medium text-gray-900">
                    {student.name || "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {student.standardName || student.standard?.name || "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {student.sectionName || student.section?.name || "—"}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {(() => {
                      const sid = student._id || student.id;
                      if (selectedStandard && feeReport?.rows) {
                        const row = feeReport.rows.find(
                          (r: any) => r.studentId === sid
                        );
                        const total = row
                          ? (row.paidTotal || 0) + (row.balanceTotal || 0)
                          : null;
                        return total != null
                          ? `₹${total.toLocaleString()}`
                          : "—";
                      }
                      const fm = sid ? feeMap[sid] : null;
                      return fm ? `₹${fm.totalFee.toLocaleString()}` : "—";
                    })()}
                  </td>
                  <td className="p-4 text-sm text-green-700 font-medium">
                    {(() => {
                      const sid = student._id || student.id;
                      if (selectedStandard && feeReport?.rows) {
                        const row = feeReport.rows.find(
                          (r: any) => r.studentId === sid
                        );
                        const paid = row?.paidTotal ?? null;
                        return paid != null ? `₹${paid.toLocaleString()}` : "—";
                      }
                      const fm = sid ? feeMap[sid] : null;
                      return fm ? `₹${fm.paid.toLocaleString()}` : "—";
                    })()}
                  </td>
                  <td className="p-4 text-sm text-red-600 font-medium">
                    {(() => {
                      const sid = student._id || student.id;
                      if (selectedStandard && feeReport?.rows) {
                        const row = feeReport.rows.find(
                          (r: any) => r.studentId === sid
                        );
                        const bal = row?.balanceTotal ?? null;
                        return bal != null ? `₹${bal.toLocaleString()}` : "—";
                      }
                      const fm = sid ? feeMap[sid] : null;
                      return fm ? `₹${fm.balance.toLocaleString()}` : "—";
                    })()}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <button
                        className="text-blue-900 hover:text-blue-700"
                        onClick={() => setEditingStudent(student)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="text-red-600 hover:text-red-500"
                        onClick={async () => {
                          const id = student._id || student.id;
                          if (!id) return;
                          if (!confirm("Delete this student?")) return;
                          try {
                            await del(`/students/${id}`);
                            setStudents(
                              students.filter((s) => (s._id || s.id) !== id)
                            );
                          } catch (e: any) {
                            alert(e?.message || "Failed to delete");
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                      <button
                        className="text-blue-900 hover:text-blue-700"
                        onClick={() => setPayStudent(student)}
                      >
                        Collect
                      </button>
                      <button className="text-gray-700 hover:text-gray-800">
                        <FileText size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subtotals footer (for current filtered list within selected standard) */}
      {selectedStandard && feeReport?.rows && filteredStudents.length > 0 && (
        <div className="mt-4 bg-white border border-gray-200 rounded p-4">
          {(() => {
            const ids = new Set(filteredStudents.map((s) => s._id || s.id));
            const rows = feeReport.rows.filter((r: any) =>
              ids.has(r.studentId)
            );
            const paid = rows.reduce(
              (a: number, r: any) => a + (r.paidTotal || 0),
              0
            );
            const balance = rows.reduce(
              (a: number, r: any) => a + (r.balanceTotal || 0),
              0
            );
            const totalFee = paid + balance;
            return (
              <div className="flex flex-wrap gap-6 text-sm">
                <div>
                  <span className="text-gray-600">Students:</span>{" "}
                  <span className="font-semibold">{rows.length}</span>
                </div>
                <div>
                  <span className="text-gray-600">Total Fee:</span>{" "}
                  <span className="font-semibold">
                    ₹{totalFee.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Paid:</span>{" "}
                  <span className="font-semibold text-green-700">
                    ₹{paid.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Balance:</span>{" "}
                  <span className="font-semibold text-red-600">
                    ₹{balance.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {showAddForm && <AddStudentForm />}
      {editingStudent && <EditStudentForm student={editingStudent} />}
      {payStudent && (
        <CollectPaymentModal
          student={payStudent}
          onClose={() => setPayStudent(null)}
          onSuccess={() => {
            // Optionally refetch the list
          }}
        />
      )}
    </div>
  );
};

export default StudentManagement;
