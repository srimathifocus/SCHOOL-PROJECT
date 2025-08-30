import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Edit2, Trash2, Users } from "lucide-react";
import { get, post, put, del } from "../api";

const StaffManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editTarget, setEditTarget] = useState<any | null>(null);

  // Add form fields
  const [addName, setAddName] = useState("");
  const [addQualification, setAddQualification] = useState("");
  const [addContactNo, setAddContactNo] = useState("");
  const [addBasicSalary, setAddBasicSalary] = useState("");
  const [addAllowances, setAddAllowances] = useState("");
  const [addDateOfJoining, setAddDateOfJoining] = useState("");

  // Edit form fields
  const [editName, setEditName] = useState("");
  const [editQualification, setEditQualification] = useState("");
  const [editContactNo, setEditContactNo] = useState("");
  const [editBasicSalary, setEditBasicSalary] = useState("");
  const [editAllowances, setEditAllowances] = useState("");
  const [editDateOfJoining, setEditDateOfJoining] = useState("");

  // Assign Standards modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignTarget, setAssignTarget] = useState<any | null>(null);
  const [standards, setStandards] = useState<any[]>([]);
  const [selectedStandards, setSelectedStandards] = useState<string[]>([]);
  const [loadingStandards, setLoadingStandards] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await get<any[]>("/staff");
        if (!mounted) return;
        setStaff(list || []);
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

  const filteredStaff = useMemo(
    () =>
      staff.filter((member) =>
        (member.name || "").toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [staff, searchTerm]
  );

  // Handlers

  const openAssign = async (member: any) => {
    setAssignTarget(member);
    setShowAssignModal(true);
    setSelectedStandards(
      (member.standards || []).map((s: any) =>
        typeof s === "string" ? s : s._id
      )
    );
    setLoadingStandards(true);
    try {
      const list = await get<any[]>("/academic/standards");
      setStandards(list || []);
    } catch (e) {
      alert((e as any)?.message || "Failed to load standards");
    } finally {
      setLoadingStandards(false);
    }
  };

  const toggleStandard = (id: string) => {
    setSelectedStandards((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const submitAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget) return;
    try {
      const updated = await post<any>(
        `/staff/${assignTarget._id}/assign-standards`,
        {
          standardIds: selectedStandards,
        }
      );
      setStaff((prev) =>
        prev.map((s) => (s._id === updated._id ? updated : s))
      );
      setShowAssignModal(false);
      setAssignTarget(null);
    } catch (err: any) {
      const details = err?.details
        ? `\nDetails: ${JSON.stringify(err.details)}`
        : "";
      alert((err?.message || "Failed to assign standards") + details);
    }
  };

  const openAdd = () => {
    setAddName("");
    setAddQualification("");
    setAddContactNo("");
    setAddBasicSalary("");
    setAddAllowances("");
    setAddDateOfJoining("");
    setShowAddForm(true);
  };

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim()) {
      alert("Name is required");
      return;
    }
    try {
      const created = await post<any>("/staff", {
        name: addName.trim(),
        qualification: addQualification.trim(),
        contactNo: addContactNo.trim(),
        salaryInfo: {
          basic: parseFloat(addBasicSalary) || 0,
          allowances: parseFloat(addAllowances) || 0,
        },
        dateOfJoining:
          addDateOfJoining && addDateOfJoining.trim()
            ? addDateOfJoining
            : undefined,
      });
      setStaff([...staff, created]);
      setShowAddForm(false);
    } catch (err: any) {
      const details = err?.details
        ? `\nDetails: ${JSON.stringify(err.details)}`
        : "";
      alert((err?.message || "Failed to add staff") + details);
    }
  };

  const openEdit = (member: any) => {
    setEditTarget(member);
    setEditName(member.name || "");
    setEditQualification(member.qualification || "");
    setEditContactNo(member.contactNo || "");
    setEditBasicSalary(member.salaryInfo?.basic?.toString() || "");
    setEditAllowances(member.salaryInfo?.allowances?.toString() || "");
    setEditDateOfJoining(
      member.dateOfJoining
        ? new Date(member.dateOfJoining).toISOString().split("T")[0]
        : ""
    );
    setShowEditForm(true);
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editName.trim()) {
      alert("Name is required");
      return;
    }
    try {
      const updated = await put<any>(`/staff/${editTarget._id}`, {
        name: editName.trim(),
        qualification: editQualification.trim(),
        contactNo: editContactNo.trim(),
        salaryInfo: {
          basic: parseFloat(editBasicSalary) || 0,
          allowances: parseFloat(editAllowances) || 0,
        },
        dateOfJoining:
          editDateOfJoining && editDateOfJoining.trim()
            ? editDateOfJoining
            : undefined,
      });
      setStaff((prev) =>
        prev.map((s) => (s._id === updated._id ? updated : s))
      );
      setShowEditForm(false);
      setEditTarget(null);
    } catch (err: any) {
      const details = err?.details
        ? `\nDetails: ${JSON.stringify(err.details)}`
        : "";
      alert((err?.message || "Failed to update staff") + details);
    }
  };

  const confirmDelete = async (member: any) => {
    if (!window.confirm(`Delete staff \"${member.name}\"?`)) return;
    try {
      await del(`/staff/${member._id}`);
      setStaff((prev) => prev.filter((s) => s._id !== member._id));
    } catch (err: any) {
      const details = err?.details
        ? `\nDetails: ${JSON.stringify(err.details)}`
        : "";
      alert((err?.message || "Failed to delete staff") + details);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-700">{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Staff Management
          </h2>
          <p className="text-gray-600">Manage teaching staff and assignments</p>
        </div>
        <button
          onClick={openAdd}
          className="bg-gray-900 text-white px-4 py-2 rounded text-sm font-medium hover:bg-gray-800 transition-colors flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Add Staff</span>
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded">
        <div className="p-4 border-b border-gray-200">
          <div className="relative max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search staff members..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-900"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Name
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Qualification
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Contact No
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Salary (Total)
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Date of Joining
                </th>
                <th className="text-left p-4 text-sm font-medium text-gray-900">
                  Class Assigned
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
              {filteredStaff.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-6 text-center text-sm text-gray-600"
                  >
                    No staff
                  </td>
                </tr>
              )}
              {filteredStaff.map((member, idx) => (
                <tr
                  key={member._id || idx}
                  className="border-t border-gray-200"
                >
                  <td className="p-4 text-sm font-medium text-gray-900">
                    {member.name}
                  </td>
                  <td className="p-4 text-sm text-gray-600">
                    {member.qualification || "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-600">
                    {member.contactNo || "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {member.salaryInfo?.total
                      ? `₹${member.salaryInfo.total.toLocaleString()}`
                      : "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-600">
                    {member.dateOfJoining
                      ? new Date(member.dateOfJoining).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {(member.standards || []).length > 0
                      ? (member.standards || [])
                          .map((std: any) => std.name || std)
                          .join(", ")
                      : "None"}
                  </td>
                  <td className="p-4 text-sm text-gray-900">
                    {member.active !== false ? "Active" : "Inactive"}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => openEdit(member)}
                        className="text-blue-900 hover:text-blue-700"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => openAssign(member)}
                        className="text-green-700 hover:text-green-600"
                        title="Assign Standards"
                      >
                        <Users size={14} />
                      </button>
                      <button
                        onClick={() => confirmDelete(member)}
                        className="text-red-600 hover:text-red-500"
                        title="Delete"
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

      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Add Staff</h3>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>
            <form className="space-y-4" onSubmit={submitAdd}>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Qualification
                </label>
                <input
                  type="text"
                  value={addQualification}
                  onChange={(e) => setAddQualification(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  placeholder="e.g. B.Ed, M.A"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Contact No
                </label>
                <input
                  type="tel"
                  value={addContactNo}
                  onChange={(e) => setAddContactNo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  placeholder="Mobile number"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Basic Salary
                  </label>
                  <input
                    type="number"
                    value={addBasicSalary}
                    onChange={(e) => setAddBasicSalary(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    placeholder="Basic amount"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Allowances
                  </label>
                  <input
                    type="number"
                    value={addAllowances}
                    onChange={(e) => setAddAllowances(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    placeholder="Allowances"
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Date of Joining
                </label>
                <input
                  type="date"
                  value={addDateOfJoining}
                  onChange={(e) => setAddDateOfJoining(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-2 border border-gray-300 rounded text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Edit Staff
              </h3>
              <button
                onClick={() => setShowEditForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>
            <form className="space-y-4" onSubmit={submitEdit}>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Qualification
                </label>
                <input
                  type="text"
                  value={editQualification}
                  onChange={(e) => setEditQualification(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  placeholder="e.g. B.Ed, M.A"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Contact No
                </label>
                <input
                  type="tel"
                  value={editContactNo}
                  onChange={(e) => setEditContactNo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  placeholder="Mobile number"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Basic Salary
                  </label>
                  <input
                    type="number"
                    value={editBasicSalary}
                    onChange={(e) => setEditBasicSalary(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    placeholder="Basic amount"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Allowances
                  </label>
                  <input
                    type="number"
                    value={editAllowances}
                    onChange={(e) => setEditAllowances(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    placeholder="Allowances"
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Date of Joining
                </label>
                <input
                  type="date"
                  value={editDateOfJoining}
                  onChange={(e) => setEditDateOfJoining(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditForm(false);
                    setEditTarget(null);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Assign Standards
              </h3>
              <button
                onClick={() => setShowAssignModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>
            <form className="space-y-4" onSubmit={submitAssign}>
              <div>
                {loadingStandards ? (
                  <div className="text-sm text-gray-600">
                    Loading standards...
                  </div>
                ) : standards.length === 0 ? (
                  <div className="text-sm text-gray-600">
                    No standards found. Create standards first.
                  </div>
                ) : (
                  <div className="max-h-64 overflow-auto border border-gray-200 rounded divide-y">
                    {standards.map((std: any) => (
                      <label
                        key={std._id}
                        className="flex items-center justify-between p-2 text-sm"
                      >
                        <span>{std.name}</span>
                        <input
                          type="checkbox"
                          checked={selectedStandards.includes(std._id)}
                          onChange={() => toggleStandard(std._id)}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-3 py-2 border border-gray-300 rounded text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-2 bg-green-700 text-white rounded text-sm hover:bg-green-800"
                  disabled={loadingStandards}
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffManagement;
