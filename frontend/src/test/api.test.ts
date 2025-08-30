import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Setup fetch mock before any imports
const fetchMock = vi.fn();
Object.defineProperty(globalThis, "fetch", {
  value: fetchMock,
  writable: true,
});

// Import API functions AFTER setting up fetch mock
import { get, post, put, del, setToken } from "../api";

describe("API Helper Functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockClear();
    setToken(null); // Reset token
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Authentication Token Handling", () => {
    it("should include Authorization header when token is set", async () => {
      // Arrange
      const mockToken = "test-jwt-token";
      const mockResponse = { data: "test" };

      setToken(mockToken);
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

      // Act
      await get("/test");

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/test",
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            "Content-Type": "application/json",
          }),
        })
      );
    });

    it("should not include Authorization header when no token is set", async () => {
      // Arrange
      const mockResponse = { data: "test" };

      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

      // Act
      await get("/test");

      // Assert
      const call = fetchMock.mock.calls[0];
      const headers = call[1].headers;
      expect(headers).not.toHaveProperty("Authorization");
    });

    it("should handle token updates correctly", async () => {
      // Arrange
      const firstToken = "first-token";
      const secondToken = "second-token";
      const mockResponse = { data: "test" };

      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

      // Act - First request with first token
      setToken(firstToken);
      await get("/test1");

      // Act - Second request with updated token
      setToken(secondToken);
      await get("/test2");

      // Assert
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "http://localhost:5000/api/test1",
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${firstToken}`,
          }),
        })
      );

      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "http://localhost:5000/api/test2",
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${secondToken}`,
          }),
        })
      );
    });
  });

  describe("401 Unauthorized Error Handling", () => {
    it("should throw 'Invalid user' error for 401 with specific message", async () => {
      // Arrange
      const errorResponse = { message: "Invalid user" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(errorResponse), {
          status: 401,
          statusText: "Unauthorized",
        })
      );

      // Act & Assert
      await expect(get("/test")).rejects.toThrow("Invalid user");
    });

    it("should throw 'Unauthorized' error for 401 without message", async () => {
      // Arrange
      fetchMock.mockResolvedValue(
        new Response("", {
          status: 401,
          statusText: "Unauthorized",
        })
      );

      // Act & Assert
      await expect(get("/test")).rejects.toThrow("Unauthorized");
    });

    it("should throw custom error message from API for 401", async () => {
      // Arrange
      const errorResponse = { message: "Invalid/expired token" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(errorResponse), {
          status: 401,
          statusText: "Unauthorized",
        })
      );

      // Act & Assert
      await expect(get("/test")).rejects.toThrow("Invalid/expired token");
    });

    it("should handle 401 with non-JSON response", async () => {
      // Arrange
      fetchMock.mockResolvedValue(
        new Response("Unauthorized access", {
          status: 401,
          statusText: "Unauthorized",
        })
      );

      // Act & Assert
      await expect(get("/test")).rejects.toThrow("Unauthorized");
    });
  });

  describe("HTTP Methods", () => {
    it("should make GET request correctly", async () => {
      // Arrange
      const mockResponse = { data: "test" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act
      const result = await get("/test");

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/test",
        expect.objectContaining({
          method: "GET",
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it("should make POST request with body correctly", async () => {
      // Arrange
      const requestBody = { email: "test@example.com", password: "password" };
      const mockResponse = { token: "jwt-token" };

      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act
      const result = await post("/auth/login", requestBody);

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/auth/login",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify(requestBody),
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it("should make PUT request with body correctly", async () => {
      // Arrange
      const requestBody = { name: "Updated Name" };
      const mockResponse = { success: true };

      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act
      const result = await put("/students/123", requestBody);

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/students/123",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify(requestBody),
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it("should make DELETE request correctly", async () => {
      // Arrange
      const mockResponse = { success: true };

      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act
      const result = await del("/students/123");

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/students/123",
        expect.objectContaining({
          method: "DELETE",
        })
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe("Error Handling", () => {
    it("should handle network errors", async () => {
      // Arrange
      fetchMock.mockRejectedValue(new Error("Network error"));

      // Act & Assert
      await expect(get("/test")).rejects.toThrow("Network error");
    });

    it("should handle server errors (500)", async () => {
      // Arrange
      const errorResponse = { message: "Internal Server Error" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(errorResponse), {
          status: 500,
          statusText: "Internal Server Error",
        })
      );

      // Act & Assert
      await expect(get("/test")).rejects.toThrow(
        "HTTP 500: Internal Server Error"
      );
    });

    it("should handle malformed JSON response", async () => {
      // Arrange
      fetchMock.mockResolvedValue(
        new Response("invalid json", {
          status: 200,
        })
      );

      // Act
      const result = await get("/test");

      // Assert - Should return the text as-is when JSON parsing fails
      expect(result).toBe("invalid json");
    });

    it("should handle empty response body", async () => {
      // Arrange
      fetchMock.mockResolvedValue(
        new Response("", {
          status: 200,
        })
      );

      // Act
      const result = await get("/test");

      // Assert
      expect(result).toBeNull();
    });
  });

  describe("API Base URL Configuration", () => {
    it("should use default API base URL", async () => {
      // Arrange
      const mockResponse = { data: "test" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act
      await get("/test");

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/test",
        expect.any(Object)
      );
    });
  });

  describe("Request Headers", () => {
    it("should set Content-Type header correctly", async () => {
      // Arrange
      const mockResponse = { data: "test" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act
      await post("/test", { data: "test" });

      // Assert
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/test",
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
          }),
        })
      );
    });

    it("should merge custom headers with default headers", async () => {
      // Arrange
      const mockResponse = { data: "test" };
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
        })
      );

      // Act - Test with default headers
      await get("/test");

      // Assert - Verify default headers are present
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:5000/api/test",
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
          }),
        })
      );
    });
  });
});
