import React, { useEffect, useMemo, useState } from "react";
import { Plus, Edit2, Trash2, BookOpen, Users } from "lucide-react";
import { get, post, put, del } from "../api";

const AcademicStructure: React.FC = () => {
  const [activeTab, setActiveTab] = useState("available");
  const [selectedStandard, setSelectedStandard] = useState("");
  const [standards, setStandards] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [availableClasses, setAvailableClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showStandardModal, setShowStandardModal] = useState(false);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [editingStandard, setEditingStandard] = useState<any | null>(null);
  const [editingSection, setEditingSection] = useState<any | null>(null);

  const loadData = async () => {
    try {
      const stds = await get<any[]>("/academic/standards");
      const fees = await get<any[]>("/fees/structure");
      const secs = await get<any[]>("/academic/sections");
      const available = await get<any[]>("/academic/available-classes");

      // merge fees into standards by standard id
      const stdsWithFees = (stds || []).map((s: any) => {
        const fs = (fees || []).find(
          (f: any) => f.standard === s._id || f.standard?._id === s._id
        );
        return { ...s, fees: fs?.fees || [] };
      });
      setStandards(stdsWithFees);
      setSections(secs || []);
      setAvailableClasses(available || []);
    } catch (e: any) {
      setError(e?.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    loadData().then(() => {
      if (!mounted) return;
    });
    return () => {
      mounted = false;
    };
  }, []);

  const filteredSections = useMemo(
    () =>
      selectedStandard
        ? sections.filter(
            (s) =>
              s.standard === selectedStandard ||
              s.standard?._id === selectedStandard
          )
        : sections,
    [sections, selectedStandard]
  );

  const handleAddStandard = () => {
    setEditingStandard(null);
    setShowStandardModal(true);
  };

  const handleEditStandard = (standard: any) => {
    setEditingStandard(standard);
    setShowStandardModal(true);
  };

  const handleAddSection = () => {
    setEditingSection(null);
    setShowSectionModal(true);
  };

  const handleEditSection = (section: any) => {
    setEditingSection(section);
    setShowSectionModal(true);
  };

  const handleDeleteStandard = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure? This will delete the standard and its fee structure."
      )
    )
      return;
    try {
      await del(`/academic/standards/${id}`);
      await del(`/fees/structure/${id}`);
      await loadData();
    } catch (e: any) {
      alert(e?.message || "Failed to delete");
    }
  };

  const handleDeleteSection = async (id: string) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      await del(`/academic/sections/${id}`);
      await loadData();
    } catch (e: any) {
      alert(e?.message || "Failed to delete");
    }
  };

  const AddStandardModal = () => {
    const [name, setName] = useState(editingStandard?.name || "");
    const [fees, setFees] = useState(
      editingStandard?.fees || [{ name: "", amount: "" }]
    );

    const handleFeeChange = (index, field, value) => {
      const newFees = [...fees];
      newFees[index][field] = value;
      setFees(newFees);
    };

    const addFee = () => {
      setFees([...fees, { name: "", amount: "" }]);
    };

    const removeFee = (index) => {
      const newFees = fees.filter((_, i) => i !== index);
      setFees(newFees);
    };

    const save = async () => {
      try {
        // create/update standard
        let std = editingStandard;
        if (!std) {
          std = await post<any>("/academic/standards", { name });
        } else if (std.name !== name) {
          std = await put<any>(`/academic/standards/${std._id || std.id}`, {
            name,
          });
        }
        const filteredFees = fees
          .filter((f) => (f.name || "").trim() && Number(f.amount) >= 0)
          .map((f) => ({ name: f.name.trim(), amount: Number(f.amount) }));
        await post("/fees/structure", {
          standard: std._id || std.id,
          fees: filteredFees,
        });
        // refresh all data
        await loadData();
        setShowStandardModal(false);
      } catch (e: any) {
        alert(e?.message || "Failed to save");
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
          <h3 className="text-lg font-semibold mb-4">
            {editingStandard ? "Edit" : "Add"} Standard
          </h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Standard Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded"
            />
            <h4 className="font-semibold">Fee Structure</h4>
            <div className="space-y-2">
              {fees.map((fee, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Fee Type (e.g., Tution Fee)"
                    value={fee.name}
                    onChange={(e) =>
                      handleFeeChange(index, "name", e.target.value)
                    }
                    className="w-1/2 px-3 py-2 border border-gray-300 rounded"
                  />
                  <input
                    type="number"
                    placeholder="Amount"
                    value={fee.amount}
                    onChange={(e) =>
                      handleFeeChange(index, "amount", e.target.value)
                    }
                    className="w-1/2 px-3 py-2 border border-gray-300 rounded"
                  />
                  <button
                    onClick={() => removeFee(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={addFee}
              className="text-sm text-blue-600 hover:underline"
            >
              + Add Fee Component
            </button>
          </div>
          <div className="flex justify-end space-x-2 mt-6">
            <button
              onClick={() => setShowStandardModal(false)}
              className="px-4 py-2 border rounded"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    );
  };

  const AddSectionModal = () => {
    const [name, setName] = useState(editingSection?.name || "");
    const [standard, setStandard] = useState(
      editingSection?.standard?._id || editingSection?.standard || ""
    );

    const save = async () => {
      try {
        if (!name.trim() || !standard) {
          return alert("Please select a standard and provide a section name.");
        }
        let sec = editingSection;
        if (!sec) {
          sec = await post<any>("/academic/sections", { name, standard });
        } else {
          sec = await put<any>(`/academic/sections/${sec._id || sec.id}`, {
            name,
            standard,
          });
        }
        // refresh all data
        await loadData();
        setShowSectionModal(false);
      } catch (e: any) {
        alert(e?.message || "Failed to save");
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
          <h3 className="text-lg font-semibold mb-4">
            {editingSection ? "Edit" : "Add"} Section
          </h3>
          <div className="space-y-4">
            <select
              value={standard}
              onChange={(e) => setStandard(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded"
            >
              <option value="">Select Standard</option>
              {standards.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Section Name (e.g., A, B, C)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded"
            />
          </div>
          <div className="flex justify-end space-x-2 mt-6">
            <button
              onClick={() => setShowSectionModal(false)}
              className="px-4 py-2 border rounded"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-700">{error}</div>;

  return (
    <div className="p-6">
      <div className="mb-6">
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
          Academic Structure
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
          Manage standards and sections for student organization
        </p>
      </div>

      <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded">
        <button
          onClick={() => setActiveTab("available")}
          style={{
            fontFamily:
              'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
            fontWeight: 600,
            fontSize: "14px",
            lineHeight: "17px",
          }}
          className={`px-4 py-2 rounded transition-colors ${
            activeTab === "available"
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Available Classes
        </button>
        <button
          onClick={() => setActiveTab("standards")}
          style={{
            fontFamily:
              'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
            fontWeight: 600,
            fontSize: "14px",
            lineHeight: "17px",
          }}
          className={`px-4 py-2 rounded transition-colors ${
            activeTab === "standards"
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Standards
        </button>
        <button
          onClick={() => setActiveTab("sections")}
          style={{
            fontFamily:
              'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
            fontWeight: 600,
            fontSize: "14px",
            lineHeight: "17px",
          }}
          className={`px-4 py-2 rounded transition-colors ${
            activeTab === "sections"
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Sections
        </button>
      </div>

      {activeTab === "available" && (
        <div className="bg-white border border-gray-200 rounded">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3
              style={{
                fontFamily:
                  'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                fontWeight: 600,
                color: "rgb(25, 40, 57)",
                fontSize: "16px",
                lineHeight: "19px",
              }}
            >
              Available Classes - Real Time Data
            </h3>
            <button
              onClick={loadData}
              className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700 transition-colors"
            >
              🔄 Refresh
            </button>
          </div>

          <div className="p-6">
            {availableClasses.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <Users size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">No Available Classes</p>
                <p className="text-sm">
                  No classes have students assigned to sections yet.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {availableClasses.map((classData) => (
                  <div
                    key={classData._id}
                    className="bg-gray-50 rounded-lg p-6"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-xl font-semibold text-blue-700 flex items-center">
                        <BookOpen size={24} className="mr-3" />
                        {classData.name}
                      </h4>
                      <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full font-semibold">
                        Total Students: {classData.totalStudents}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {classData.sections.map((section) => (
                        <div
                          key={section._id}
                          className="bg-white rounded-lg p-4 border border-gray-200 hover:border-blue-300 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <Users
                                size={20}
                                className="text-green-600 mr-2"
                              />
                              <span className="font-medium text-gray-800">
                                Section {section.name}
                              </span>
                            </div>
                            <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                              {section.studentCount} students
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "standards" && (
        <div className="bg-white border border-gray-200 rounded">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3
              style={{
                fontFamily:
                  'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                fontWeight: 600,
                color: "rgb(25, 40, 57)",
                fontSize: "16px",
                lineHeight: "19px",
              }}
            >
              Standards
            </h3>
            <button
              onClick={handleAddStandard}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus size={16} />
              <span
                style={{
                  fontFamily: 'Inter, "Inter Placeholder", sans-serif',
                  fontWeight: 500,
                  fontSize: "12px",
                  lineHeight: "14px",
                }}
              >
                Add Standard
              </span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    className="text-left p-4"
                    style={{
                      fontFamily:
                        'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                      fontWeight: 600,
                      color: "rgb(25, 40, 57)",
                      fontSize: "14px",
                      lineHeight: "17px",
                    }}
                  >
                    Standard Name
                  </th>
                  <th
                    className="text-left p-4"
                    style={{
                      fontFamily:
                        'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                      fontWeight: 600,
                      color: "rgb(25, 40, 57)",
                      fontSize: "14px",
                      lineHeight: "17px",
                    }}
                  >
                    Actions
                  </th>
                  <th
                    className="text-left p-4"
                    style={{
                      fontFamily:
                        'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                      fontWeight: 600,
                      color: "rgb(25, 40, 57)",
                      fontSize: "14px",
                      lineHeight: "17px",
                    }}
                  >
                    Fees
                  </th>
                </tr>
              </thead>
              <tbody>
                {standards.map((standard) => (
                  <tr
                    key={standard._id || standard.id}
                    className="border-t border-gray-200"
                  >
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <BookOpen size={16} className="text-blue-600" />
                        <span
                          style={{
                            fontFamily:
                              'Inter-Medium, Inter, "Inter Placeholder", sans-serif',
                            fontWeight: 500,
                            color: "rgb(25, 40, 57)",
                            fontSize: "14px",
                            lineHeight: "17px",
                          }}
                        >
                          {standard.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEditStandard(standard)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteStandard(standard._id)}
                          className="text-red-600 hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="p-4 text-sm">
                      {standard.fees?.length > 0 ? (
                        <span>
                          {standard.fees.reduce(
                            (acc, fee) => acc + fee.amount,
                            0
                          )}
                        </span>
                      ) : (
                        <span>Not set</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "sections" && (
        <div className="bg-white border border-gray-200 rounded">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3
              style={{
                fontFamily:
                  'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                fontWeight: 600,
                color: "rgb(25, 40, 57)",
                fontSize: "16px",
                lineHeight: "19px",
              }}
            >
              Sections
            </h3>
            <button
              onClick={handleAddSection}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus size={16} />
              <span
                style={{
                  fontFamily: 'Inter, "Inter Placeholder", sans-serif',
                  fontWeight: 500,
                  fontSize: "12px",
                  lineHeight: "14px",
                }}
              >
                Add Section
              </span>
            </button>
          </div>

          <div className="p-4">
            <label className="text-sm text-gray-600">Filter by Standard</label>
            <select
              value={selectedStandard}
              onChange={(e) => setSelectedStandard(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded text-sm"
            >
              <option value="">All Standards</option>
              {standards.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    className="text-left p-4"
                    style={{
                      fontFamily:
                        'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                      fontWeight: 600,
                      color: "rgb(25, 40, 57)",
                      fontSize: "14px",
                      lineHeight: "17px",
                    }}
                  >
                    Section Name
                  </th>
                  <th
                    className="text-left p-4"
                    style={{
                      fontFamily:
                        'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                      fontWeight: 600,
                      color: "rgb(25, 40, 57)",
                      fontSize: "14px",
                      lineHeight: "17px",
                    }}
                  >
                    Standard
                  </th>
                  <th
                    className="text-left p-4"
                    style={{
                      fontFamily:
                        'Inter-SemiBold, Inter, "Inter Placeholder", sans-serif',
                      fontWeight: 600,
                      color: "rgb(25, 40, 57)",
                      fontSize: "14px",
                      lineHeight: "17px",
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSections.map((section) => (
                  <tr
                    key={section._id || section.id}
                    className="border-t border-gray-200"
                  >
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <Users size={16} className="text-green-600" />
                        <span
                          style={{
                            fontFamily:
                              'Inter-Medium, Inter, "Inter Placeholder", sans-serif',
                            fontWeight: 500,
                            color: "rgb(25, 40, 57)",
                            fontSize: "14px",
                            lineHeight: "17px",
                          }}
                        >
                          {section.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {section.standard?.name || "N/A"}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEditSection(section)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteSection(section._id)}
                          className="text-red-600 hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showStandardModal && <AddStandardModal />}
      {showSectionModal && <AddSectionModal />}
    </div>
  );
};

export default AcademicStructure;
