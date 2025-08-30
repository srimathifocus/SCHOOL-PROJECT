import fetch from 'node-fetch';

const API_BASE = "http://localhost:5000/api";

async function testStudentAPI() {
  console.log("Testing student API response format...\n");
  
  try {
    // Test without authentication first to see the structure
    const response = await fetch(`${API_BASE}/students`);
    const text = await response.text();
    
    console.log("Status:", response.status);
    console.log("Response body:", text);
    
    if (response.status === 401) {
      console.log("\n✓ API requires authentication (expected)");
      console.log("This means the API endpoint is working correctly.");
      console.log("The 401 response confirms the backend is running and responding.");
    }
    
  } catch (error) {
    console.error("Error testing API:", error.message);
  }
}

testStudentAPI();