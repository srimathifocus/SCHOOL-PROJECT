// Debug script to test authentication flow
// Note: Remove jwt import as it's not available in browser
// import jwt from "jsonwebtoken";

// Helper function to decode JWT token without verification (for debugging)
function decodeJWTPayload(token: string) {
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
    return { error: "Failed to decode JWT", details: error.message };
  }
}

// Helper function to check token expiration
function isTokenExpired(token: string) {
  const decoded = decodeJWTPayload(token);
  if (decoded.error) return { error: decoded.error };

  const currentTime = Math.floor(Date.now() / 1000);
  const isExpired = decoded.exp && decoded.exp < currentTime;

  return {
    isExpired,
    exp: decoded.exp,
    currentTime,
    expiresIn: decoded.exp ? decoded.exp - currentTime : null,
  };
}

// Main debug function
export async function debugAuthentication() {
  console.log("🔍 Starting Authentication Debug...\n");

  // Check localStorage
  const storedToken = localStorage.getItem("token");
  const storedUser = localStorage.getItem("user");

  console.log("📱 LocalStorage Check:");
  console.log("Token exists:", !!storedToken);
  console.log("User exists:", !!storedUser);

  if (storedUser) {
    try {
      const user = JSON.parse(storedUser);
      console.log("User data:", user);
    } catch (e) {
      console.log("❌ Invalid user data in localStorage:", e.message);
    }
  }

  if (storedToken) {
    console.log("\n🔑 Token Analysis:");
    console.log("Token length:", storedToken.length);
    console.log("Token preview:", storedToken.substring(0, 50) + "...");

    // Decode token payload
    const decoded = decodeJWTPayload(storedToken);
    if (decoded.error) {
      console.log("❌ Token decode error:", decoded.error);
    } else {
      console.log("Token payload:", decoded);

      // Check expiration
      const expInfo = isTokenExpired(storedToken);
      if (expInfo.error) {
        console.log("❌ Token expiration check error:", expInfo.error);
      } else {
        console.log("Token expired:", expInfo.isExpired);
        if (expInfo.expiresIn) {
          console.log("Expires in:", expInfo.expiresIn, "seconds");
        }
      }
    }

    // Test API call
    console.log("\n🌐 Testing API Call:");
    try {
      const response = await fetch("http://localhost:5000/api/students", {
        headers: {
          Authorization: `Bearer ${storedToken}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Response status:", response.status);
      console.log("Response statusText:", response.statusText);

      const responseHeaders = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });
      console.log("Response headers:", responseHeaders);

      const responseText = await response.text();
      console.log("Response body:", responseText.substring(0, 200));

      if (response.status === 401) {
        console.log("❌ 401 Unauthorized - Token is invalid or user issue");
        try {
          const errorData = JSON.parse(responseText);
          console.log("Error details:", errorData);
        } catch (e) {
          console.log("Non-JSON error response");
        }
      }
    } catch (error) {
      console.log("❌ Network error:", error.message);
    }
  } else {
    console.log("\n⚠️ No token found - user needs to login");
  }

  console.log("\n✅ Debug complete!");
}

// Export for use in browser console
(window as any).debugAuth = debugAuthentication;
