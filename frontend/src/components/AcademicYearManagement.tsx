import React, { useState, useEffect } from "react";
import {
  Plus,
  Calendar,
  CheckCircle,
  Edit2,
  Trash2,
  Settings,
  AlertCircle,
} from "lucide-react";
import { get, post, put, del } from "../api";

interface AcademicYear {
  _id: string;
  name: string;
  displayName: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isCurrent: boolean;
  description?: string;
}

const AcademicYearManagement: React.FC = () => {
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    displayName: "",
    startDate: "",
    endDate: "",
    description: "",
    isActive: false,
    isCurrent: false,
  });

  const loadAcademicYears = async () => {
    try {
      setLoading(true);
      const years = await get<AcademicYear[]>("/academic-years");
      setAcademicYears(years || []);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load academic years");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAcademicYears();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingYear) {
        await put(`/academic-years/${editingYear._id}`, formData);
      } else {
        await post("/academic-years", formData);
      }

      await loadAcademicYears();
      resetForm();
      setShowCreateModal(false);
      setEditingYear(null);
    } catch (err: any) {
      alert(err.message || "Failed to save academic year");
    }
  };

  const handleEdit = (year: AcademicYear) => {
    setEditingYear(year);
    setFormData({
      name: year.name,
      displayName: year.displayName,
      startDate: year.startDate.split("T")[0],
      endDate: year.endDate.split("T")[0],
      description: year.description || "",
      isActive: year.isActive,
      isCurrent: year.isCurrent,
    });
    setShowCreateModal(true);
  };

  const handleSetCurrent = async (yearId: string) => {
    try {
      await put(`/academic-years/${yearId}/set-current`, {});
      await loadAcademicYears();
    } catch (err: any) {
      alert(err.message || "Failed to set current academic year");
    }
  };

  const handleDelete = async (yearId: string) => {
    if (!confirm("Are you sure you want to delete this academic year?")) {
      return;
    }

    try {
      await del(`/academic-years/${yearId}`);
      await loadAcademicYears();
    } catch (err: any) {
      alert(err.message || "Failed to delete academic year");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      displayName: "",
      startDate: "",
      endDate: "",
      description: "",
      isActive: false,
      isCurrent: false,
    });
  };

  const generateAcademicYear = (startYear: number) => {
    const endYear = startYear + 1;
    const name = `${startYear}-${endYear.toString().slice(-2)}`;
    const displayName = `September ${startYear} - August ${endYear}`;
    const startDate = `${startYear}-09-01`;
    const endDate = `${endYear}-08-31`;

    setFormData({
      name,
      displayName,
      startDate,
      endDate,
      description: `Academic Year ${displayName}`,
      isActive: false,
      isCurrent: false,
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Academic Years
          </h2>
          <p className="text-gray-600">
            Manage academic years for student progression and expense tracking
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingYear(null);
            setShowCreateModal(true);
          }}
          className="bg-blue-900 text-white px-4 py-2 rounded-lg hover:bg-blue-800 flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Add Academic Year</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center space-x-2">
            <AlertCircle size={16} className="text-red-600" />
            <span className="text-red-800">{error}</span>
          </div>
        </div>
      )}

      {/* Academic Years List */}
      <div className="bg-white border border-gray-200 rounded-lg">
        {academicYears.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Academic Years
            </h3>
            <p className="text-gray-600 mb-4">
              Get started by creating your first academic year
            </p>
            <button
              onClick={() => {
                generateAcademicYear(new Date().getFullYear());
                setShowCreateModal(true);
              }}
              className="bg-blue-900 text-white px-4 py-2 rounded-lg hover:bg-blue-800"
            >
              Create Current Academic Year
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {academicYears.map((year) => (
              <div key={year._id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-medium text-gray-900">
                        {year.displayName}
                      </h3>
                      <span className="text-sm text-gray-500">
                        ({year.name})
                      </span>
                      {year.isCurrent && (
                        <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full flex items-center space-x-1">
                          <CheckCircle size={12} />
                          <span>Current</span>
                        </span>
                      )}
                      {year.isActive && (
                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm text-gray-600">
                      {new Date(year.startDate).toLocaleDateString()} -{" "}
                      {new Date(year.endDate).toLocaleDateString()}
                    </div>
                    {year.description && (
                      <div className="mt-1 text-sm text-gray-500">
                        {year.description}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {!year.isCurrent && (
                      <button
                        onClick={() => handleSetCurrent(year._id)}
                        className="text-green-600 hover:text-green-700 p-1 rounded hover:bg-green-50"
                        title="Set as current academic year"
                      >
                        <Settings size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => handleEdit(year)}
                      className="text-blue-600 hover:text-blue-700 p-1 rounded hover:bg-blue-50"
                      title="Edit academic year"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(year._id)}
                      className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50"
                      title="Delete academic year"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingYear ? "Edit Academic Year" : "Create Academic Year"}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingYear(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name (e.g., 2024-25) *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Display Name *
                </label>
                <input
                  type="text"
                  value={formData.displayName}
                  onChange={(e) =>
                    setFormData({ ...formData, displayName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="September 2024 - August 2025"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData({ ...formData, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) =>
                      setFormData({ ...formData, endDate: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.isCurrent}
                    onChange={(e) =>
                      setFormData({ ...formData, isCurrent: e.target.checked })
                    }
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">
                    Set as current academic year
                  </span>
                </label>
              </div>

              {/* Quick Generate Options */}
              {!editingYear && (
                <div className="border-t pt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quick Generate:
                  </label>
                  <div className="flex space-x-2">
                    {[2024, 2025, 2026].map((year) => (
                      <button
                        key={year}
                        type="button"
                        onClick={() => generateAcademicYear(year)}
                        className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded"
                      >
                        {year}-{(year + 1).toString().slice(-2)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingYear(null);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-800"
                >
                  {editingYear ? "Update" : "Create"} Academic Year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicYearManagement;
