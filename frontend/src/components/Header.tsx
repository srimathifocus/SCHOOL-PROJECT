import React, { useState } from "react";
import { GraduationCap, User, ChevronDown } from "lucide-react";
import { useAuth } from "../AuthContext";

interface HeaderProps {
  user: {
    name: string;
    role: string;
  };
  activeSection: string;
  onSectionChange: (section: string) => void;
  isRealTimeConnected?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  user,
  activeSection,
  onSectionChange,
  isRealTimeConnected = false,
}) => {
  const [isUtilsOpen, setIsUtilsOpen] = useState(false);
  const { logout } = useAuth();

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "students", label: "Student Management" },
    { id: "staff", label: "Staff Management" },
    { id: "fees", label: "Fees Management" },
    { id: "transport", label: "Transport" },
  ];

  const utilsItems = [
    { id: "export", label: "Export Data" },
    { id: "import", label: "Import Data" },
  ];

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-2">
      <div className="flex items-center justify-between whitespace-nowrap gap-4">
        <div className="flex items-center space-x-3">
          <div
            className="bg-blue-600 text-white p-1.5 rounded"
            title="Little Flower"
          >
            <GraduationCap size={20} />
          </div>
          <div>
            <h1
              style={{
                fontFamily:
                  'Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
                fontWeight: 700,
                color: "#1e40af",
                fontSize: "18px",
                lineHeight: "20px",
                letterSpacing: "0.2px",
              }}
            >
              Little Flower            </h1>
          </div>
        </div>

        <nav className="flex items-center gap-6">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              style={{
                fontFamily:
                  "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial",
                fontWeight: 600,
                color:
                  activeSection === item.id
                    ? "#1e3a8a" // blue-900 when active
                    : "#111827", // gray-900
                fontSize: "13px",
                lineHeight: "16px",
                letterSpacing: "0.2px",
              }}
              className="hover:text-blue-600 transition-colors"
            >
              {item.label}
            </button>
          ))}

          <div className="relative">
            <button
              onClick={() => setIsUtilsOpen(!isUtilsOpen)}
              style={{
                fontFamily:
                  "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial",
                fontWeight: 600,
                color:
                  activeSection === "export" || activeSection === "import"
                    ? "#1e3a8a"
                    : "#111827",
                fontSize: "13px",
                lineHeight: "16px",
                letterSpacing: "0.2px",
              }}
              className="flex items-center gap-1 hover:text-blue-600 transition-colors"
            >
              <span>Utils</span>
              <ChevronDown
                size={14}
                className={`transition-transform ${
                  isUtilsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isUtilsOpen && (
              <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded shadow-sm min-w-40 z-50 text-sm">
                <button
                  onClick={() => {
                    onSectionChange("academic");
                    setIsUtilsOpen(false);
                  }}
                  style={{
                    fontFamily: "sans-serif",
                    fontWeight: 400,
                    color: "rgb(0, 0, 0)",
                    fontSize: "12px",
                    lineHeight: "normal",
                  }}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-50"
                >
                  Academic Structure
                </button>
                {utilsItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSectionChange(item.id);
                      setIsUtilsOpen(false);
                    }}
                    style={{
                      fontFamily: "sans-serif",
                      fontWeight: 400,
                      color: "rgb(0, 0, 0)",
                      fontSize: "12px",
                      lineHeight: "normal",
                    }}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center space-x-3">
          {/* Real-time connection status */}
          <div className="flex items-center space-x-1">
            <div
              className={`w-2 h-2 rounded-full ${
                isRealTimeConnected ? "bg-green-500" : "bg-red-500"
              }`}
              title={
                isRealTimeConnected
                  ? "Real-time connected"
                  : "Real-time disconnected"
              }
            />
            <span className="text-xs text-gray-500">
              {isRealTimeConnected ? "Live" : "Offline"}
            </span>
          </div>
          <User size={16} className="text-gray-600" />
          <div className="text-right leading-tight">
            <p
              style={{
                fontFamily: "sans-serif",
                fontWeight: 400,
                color: "rgb(0, 0, 0)",
                fontSize: "12px",
                lineHeight: "normal",
              }}
            >
              {user.name}
            </p>
            <p
              style={{
                fontFamily: 'Inter, "Inter Placeholder", sans-serif',
                fontWeight: 500,
                color: "rgb(48, 94, 255)",
                fontSize: "10px",
                lineHeight: "12px",
              }}
            >
              {user.role}
            </p>
            <button
              onClick={logout}
              className="text-xs text-red-600 hover:text-red-700 mt-1"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
