import React, { useState } from "react";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import AcademicStructure from "./components/AcademicStructure";
import StudentManagement from "./components/StudentManagement";
import StaffManagement from "./components/StaffManagement";
import FeesManagement from "./components/FeesManagement";
import Transport from "./components/Transport";
import Utils from "./components/Utils";
import Login from "./components/Login";
import { useAuth } from "./AuthContext";
import useRealTime from "./hooks/useRealTime";

function App() {
  const [activeSection, setActiveSection] = useState("dashboard");
  const { user } = useAuth();

  // Initialize real-time connection
  const { isConnected } = useRealTime({
    onBusRouteCreated: (route) => {
      console.log("🚌 New bus route created:", route);
    },
    onBusRouteUpdated: (route) => {
      console.log("🚌 Bus route updated:", route);
    },
    onBusRouteDeleted: (data) => {
      console.log("🚌 Bus route deleted:", data);
    },
    onFeeStructureUpdated: (structure) => {
      console.log("💰 Fee structure updated:", structure);
    },
    onFeeStructureDeleted: (data) => {
      console.log("💰 Fee structure deleted:", data);
    },
    onPaymentCollected: (data) => {
      console.log("💳 Payment collected:", data);
    },
  });

  const renderContent = () => {
    switch (activeSection) {
      case "dashboard":
        return <Dashboard />;
      case "academic":
        return <AcademicStructure />;
      case "students":
        return (
          <StudentManagement
            onNavigateToAcademic={() => setActiveSection("academic")}
          />
        );
      case "staff":
        return <StaffManagement />;
      case "fees":
        return <FeesManagement />;
      case "transport":
        return <Transport />;
      case "export":
      case "import":
        return <Utils section={activeSection} />;
      default:
        return <Dashboard />;
    }
  };

  if (!user) return <Login />;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        user={{ name: user.email, role: user.role }}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        isRealTimeConnected={isConnected}
      />
      <main className="min-h-[calc(100vh-120px)]">{renderContent()}</main>
    </div>
  );
}

export default App;
