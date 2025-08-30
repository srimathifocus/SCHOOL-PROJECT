import React from "react";
import { useAuth } from "../AuthContext";

const AuthDebugger: React.FC = () => {
  const { user, token } = useAuth();

  const decodeJWTPayload = (token: string) => {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) {
        return { error: "Invalid JWT format" };
      }

      const payload = parts[1];
      const decoded = JSON.parse(
        atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
      );
      return decoded;
    } catch (error) {
      return {
        error: "Failed to decode JWT",
        details: (error as Error).message,
      };
    }
  };

  const testCurrentToken = async () => {
    if (!token) {
      console.log("❌ No token available");
      return;
    }

    console.log("🔍 Starting Token Debug...");
    console.log("Token:", token);

    // Decode token
    const decoded = decodeJWTPayload(token);
    console.log("Decoded payload:", decoded);

    // Test API call
    try {
      console.log("🌐 Testing API call to /api/students...");
      const response = await fetch("http://localhost:5000/api/students", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Response status:", response.status);
      console.log("Response statusText:", response.statusText);

      const responseText = await response.text();
      console.log("Response body:", responseText);

      if (response.status === 401) {
        console.log("❌ 401 Unauthorized!");
        try {
          const errorData = JSON.parse(responseText);
          console.log("Error details:", errorData);
        } catch (e) {
          console.log("Non-JSON error response");
        }
      } else if (response.status === 200) {
        console.log("✅ API call successful!");
      }
    } catch (error) {
      console.log("❌ Network error:", (error as Error).message);
    }
  };

  const refreshToken = () => {
    console.log("🔄 Refreshing page to re-login...");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.reload();
  };

  return (
    <div className="fixed bottom-4 right-4 bg-red-100 border border-red-300 p-4 rounded shadow-lg z-50">
      <h3 className="font-bold text-red-800 mb-2">Auth Debugger</h3>
      <div className="text-sm text-red-700 space-y-2">
        <div>User: {user?.email || "None"}</div>
        <div>Role: {user?.role || "None"}</div>
        <div>Token: {token ? "Present" : "Missing"}</div>

        <div className="space-y-1 mt-3">
          <button
            onClick={testCurrentToken}
            className="block w-full bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700"
          >
            Debug Current Token
          </button>
          <button
            onClick={refreshToken}
            className="block w-full bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700"
          >
            Clear & Re-login
          </button>
        </div>

        <div className="text-xs mt-2">
          Check browser console for debug output
        </div>
      </div>
    </div>
  );
};

export default AuthDebugger;
