import React from 'react';
import { Download, Upload, Database, FileText, Calendar } from 'lucide-react';

interface UtilsProps {
  section: string;
}

const Utils: React.FC<UtilsProps> = ({ section }) => {
  const exportOptions = [
    {
      title: 'Student Data Export',
      description: 'Export all student records to Excel',
      icon: FileText,
      action: 'export-students'
    },
    {
      title: 'Staff Data Export',
      description: 'Export staff information to Excel',
      icon: FileText,
      action: 'export-staff'
    },
    {
      title: 'Fee Records Export',
      description: 'Export fee collection records',
      icon: FileText,
      action: 'export-fees'
    },
    {
      title: 'Database Backup',
      description: 'Create complete database backup',
      icon: Database,
      action: 'backup-db'
    }
  ];

  const importOptions = [
    {
      title: 'Bulk Student Import',
      description: 'Import students from Excel/CSV file',
      icon: Upload,
      action: 'import-students'
    },
    {
      title: 'Staff Data Import',
      description: 'Import staff records from file',
      icon: Upload,
      action: 'import-staff'
    },
    {
      title: 'Database Restore',
      description: 'Restore from backup file',
      icon: Database,
      action: 'restore-db'
    }
  ];

  if (section === 'export') {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Export Data</h2>
          <p className="text-gray-600">Export system data to various formats</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {exportOptions.map((option, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded p-6">
              <div className="flex items-start space-x-4">
                <div className="bg-blue-900 text-white p-3 rounded">
                  <option.icon size={20} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{option.title}</h3>
                  <p className="text-gray-600 mb-4">{option.description}</p>
                  <button className="bg-gray-900 text-white px-4 py-2 rounded text-sm font-medium hover:bg-gray-800 transition-colors flex items-center space-x-2">
                    <Download size={16} />
                    <span>Export Now</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-blue-50 border border-blue-200 rounded p-4">
          <div className="flex items-start space-x-3">
            <Calendar className="text-blue-900 mt-0.5" size={16} />
            <div>
              <p className="text-sm font-medium text-blue-900">Scheduled Exports</p>
              <p className="text-sm text-blue-700 mt-1">
                Set up automatic daily, weekly, or monthly data exports to keep your records backed up.
              </p>
              <button className="mt-2 text-sm text-blue-900 font-medium hover:underline">
                Configure Schedule →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'import') {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Import Data</h2>
          <p className="text-gray-600">Import data from external files</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {importOptions.map((option, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded p-6">
              <div className="flex items-start space-x-4">
                <div className="bg-green-700 text-white p-3 rounded">
                  <option.icon size={20} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{option.title}</h3>
                  <p className="text-gray-600 mb-4">{option.description}</p>
                  <div className="space-y-2">
                    <input
                      type="file"
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
                      accept=".xlsx,.csv,.json"
                    />
                    <button className="bg-gray-900 text-white px-4 py-2 rounded text-sm font-medium hover:bg-gray-800 transition-colors flex items-center space-x-2">
                      <Upload size={16} />
                      <span>Import Now</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded p-4">
          <div className="flex items-start space-x-3">
            <div className="text-yellow-600 mt-0.5">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-yellow-800">Important Notice</p>
              <p className="text-sm text-yellow-700 mt-1">
                Please ensure your import files follow the correct format. Download sample templates before importing to avoid data errors.
              </p>
              <button className="mt-2 text-sm text-yellow-800 font-medium hover:underline">
                Download Templates →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default Utils;