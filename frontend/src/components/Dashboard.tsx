import React from "react";
import {
  Users,
  FileText,
  UserCheck,
  IndianRupee,
  Plus,
  DollarSign,
  BarChart3,
  Settings,
  Calendar,
} from "lucide-react";

const Dashboard = () => {
  // Sample data - you'll replace this with your actual data fetching
  const stats = [
    {
      value: "1,247",
      label: "Active Students",
      change: "+ 3.2%",
      changeType: "positive",
      icon: Users,
      color: "text-blue-500",
    },
    {
      value: "83",
      label: "TC Issued Students",
      change: "- 1.5%",
      changeType: "negative",
      icon: FileText,
      color: "text-red-500",
    },
    {
      value: "156",
      label: "Total Staff Members",
      change: "",
      changeType: "neutral",
      icon: UserCheck,
      color: "text-green-500",
    },
    {
      value: "₹24.5L",
      label: "Collected / ₹28.7L Total",
      change: "",
      changeType: "neutral",
      icon: IndianRupee,
      color: "text-purple-500",
    },
  ];

  const quickActions = [
    { label: "Add New Student", icon: Plus, color: "text-blue-500" },
    { label: "Collect Fee", icon: DollarSign, color: "text-green-500" },
    { label: "Generate Reports", icon: BarChart3, color: "text-orange-500" },
    { label: "Manage Staff", icon: Settings, color: "text-gray-500" },
  ];

  const recentFeeCollections = [
    {
      name: "Alice Johnson",
      class: "Class 10-A",
      amount: "₹15,000",
      date: "2024-01-15",
      status: "Paid",
    },
    {
      name: "Bob Smith",
      class: "Class 9-B",
      amount: "₹15,000",
      date: "2024-01-15",
      status: "Paid",
    },
    {
      name: "Carol Williams",
      class: "Class 11-A",
      amount: "₹15,000",
      date: "2024-01-14",
      status: "Paid",
    },
    {
      name: "David Brown",
      class: "Class 8-A",
      amount: "₹15,000",
      date: "2024-01-14",
      status: "Pending",
    },
    {
      name: "Eva Davis",
      class: "Class 7-B",
      amount: "₹15,000",
      date: "2024-01-13",
      status: "Paid",
    },
  ];

  const importantUpdates = [
    {
      title: "Today's Collections",
      description: "₹1,25,000 collected today",
      time: "2 hours ago",
      icon: DollarSign,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Pending Dues",
      description: "15 students have pending fees",
      time: "4 hours ago",
      icon: FileText,
      color: "bg-orange-100 text-orange-600",
    },
    {
      title: "New Admissions",
      description: "3 new admission requests",
      time: "6 hours ago",
      icon: Users,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Staff Attendance",
      description: "2 staff members on leave today",
      time: "8 hours ago",
      icon: UserCheck,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  const upcomingEvents = [
    { title: "Annual Sports Day", date: "Jan 20", type: "Event" },
    { title: "Parent-Teacher Meeting", date: "Jan 25", type: "Meeting" },
    { title: "Term 1 Examination", date: "Feb 01", type: "Exam" },
  ];

  const classData = [
    { class: "Class 6", students: 145 },
    { class: "Class 8", students: 135 },
    { class: "Class 10", students: 150 },
    { class: "Class 12", students: 140 },
  ];

  const maxStudents = Math.max(...classData.map((c) => c.students));

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-lg border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                    {stat.change && (
                      <span
                        className={`text-sm font-medium ${
                          stat.changeType === "positive"
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {stat.change}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-bold text-gray-900 mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600">{stat.label}</div>
                  {index === 2 && (
                    <div className="text-xs text-gray-500 mt-1">
                      124 Teachers, 32 Admin
                    </div>
                  )}
                  {index === 3 && (
                    <div className="mt-2">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-purple-600 h-2 rounded-full"
                          style={{ width: "85%" }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <action.icon className={`w-8 h-8 ${action.color} mb-2`} />
                <span className="text-sm font-medium text-gray-700">
                  {action.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Fee Collections */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Recent Fee Collections
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left text-sm font-medium text-gray-500 pb-3">
                      Student Name
                    </th>
                    <th className="text-left text-sm font-medium text-gray-500 pb-3">
                      Class
                    </th>
                    <th className="text-left text-sm font-medium text-gray-500 pb-3">
                      Amount
                    </th>
                    <th className="text-left text-sm font-medium text-gray-500 pb-3">
                      Date
                    </th>
                    <th className="text-left text-sm font-medium text-gray-500 pb-3">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentFeeCollections.map((fee, index) => (
                    <tr key={index} className="border-b border-gray-100">
                      <td className="py-3 text-sm font-medium text-gray-900">
                        {fee.name}
                      </td>
                      <td className="py-3 text-sm text-gray-600">
                        {fee.class}
                      </td>
                      <td className="py-3 text-sm text-gray-900">
                        {fee.amount}
                      </td>
                      <td className="py-3 text-sm text-gray-600">{fee.date}</td>
                      <td className="py-3">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            fee.status === "Paid"
                              ? "bg-green-100 text-green-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {fee.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Important Updates */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Important Updates
            </h3>
            <div className="space-y-4">
              {importantUpdates.map((update, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${update.color}`}>
                    <update.icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900">
                      {update.title}
                    </div>
                    <div className="text-sm text-gray-600">
                      {update.description}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {update.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          {/* Class Distribution */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Class Distribution
            </h3>
            <div className="space-y-4">
              {classData.map((item, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-900">
                      {item.class}
                    </span>
                    <span className="text-gray-600">{item.students}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-8 flex items-center">
                    <div
                      className="bg-blue-600 h-6 rounded-full mx-1 flex items-center justify-center text-white text-xs font-medium"
                      style={{
                        width: `${(item.students / maxStudents) * 90}%`,
                      }}
                    >
                      {item.students}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Fee Collection Timeline */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Fee Collection Timeline
            </h3>
            <div className="h-48 flex items-end justify-between gap-2 mb-4">
              <div
                className="flex-1 bg-gray-100 rounded-t-lg relative"
                style={{ height: "60%" }}
              >
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-600">
                  Jan
                </div>
              </div>
              <div
                className="flex-1 bg-gray-100 rounded-t-lg relative"
                style={{ height: "70%" }}
              >
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-600">
                  Feb
                </div>
              </div>
              <div
                className="flex-1 bg-gray-100 rounded-t-lg relative"
                style={{ height: "85%" }}
              >
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-600">
                  Mar
                </div>
              </div>
              <div
                className="flex-1 bg-gray-100 rounded-t-lg relative"
                style={{ height: "90%" }}
              >
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-600">
                  Apr
                </div>
              </div>
              <div
                className="flex-1 bg-gray-100 rounded-t-lg relative"
                style={{ height: "75%" }}
              >
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-600">
                  May
                </div>
              </div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 border-t pt-2">
              <span>0</span>
              <span>65000</span>
              <span>130000</span>
              <span>195000</span>
              <span>260000</span>
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Upcoming Events
            </h3>
            <div className="space-y-4">
              {upcomingEvents.map((event, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">
                      {event.title}
                    </div>
                    <div className="text-xs text-gray-500">
                      {event.date} • {event.type}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
