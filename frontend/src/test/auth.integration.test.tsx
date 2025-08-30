import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "../AuthContext";

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

// Mock fetch globally
const mockFetch = vi.fn();
Object.defineProperty(globalThis, "fetch", {
  value: mockFetch,
  writable: true,
});

// Test component to interact with auth context
const AuthTestComponent = () => {
  const { user, token, login, logout, isLoading } = useAuth();

  const handleLogin = async () => {
    try {
      await login("admin@focus.com", "password123");
    } catch (error) {
      console.log("Login error:", error);
    }
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <div>
      <div data-testid="loading">{isLoading ? "loading" : "not-loading"}</div>
      <div data-testid="user">{user ? JSON.stringify(user) : "no-user"}</div>
      <div data-testid="token">{token || "no-token"}</div>
      <button onClick={handleLogin} data-testid="login-btn">
        Login
      </button>
      <button onClick={handleLogout} data-testid="logout-btn">
        Logout
      </button>
    </div>
  );
};

describe("Authentication Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockClear();
    localStorageMock.getItem.mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should handle successful login", async () => {
    // Arrange
    const mockLoginResponse = {
      token: "mock-jwt-token",
      user: {
        id: "123",
        email: "admin@focus.com",
        role: "admin",
      },
    };

    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(mockLoginResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <AuthProvider>
        <AuthTestComponent />
      </AuthProvider>
    );

    // Act
    const loginBtn = screen.getByTestId("login-btn");
    fireEvent.click(loginBtn);

    // Assert
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:5000/api/auth/login",
        expect.objectContaining({
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: "admin@focus.com",
            password: "password123",
          }),
        })
      );
    });

    // Verify localStorage was updated
    await waitFor(() => {
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "token",
        "mock-jwt-token"
      );
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "user",
        JSON.stringify(mockLoginResponse.user)
      );
    });

    // Verify UI reflects the logged-in state
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent(
        JSON.stringify(mockLoginResponse.user)
      );
      expect(screen.getByTestId("token")).toHaveTextContent("mock-jwt-token");
    });
  });

  it("should handle login failure", async () => {
    // Arrange
    const mockErrorResponse = { message: "Invalid credentials" };

    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(mockErrorResponse), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <AuthProvider>
        <AuthTestComponent />
      </AuthProvider>
    );

    // Act
    const loginBtn = screen.getByTestId("login-btn");
    fireEvent.click(loginBtn);

    // Assert
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalled();
    });

    // Verify user remains null
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("no-user");
      expect(screen.getByTestId("token")).toHaveTextContent("no-token");
    });

    // Verify localStorage was not updated
    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });

  it("should handle logout", async () => {
    // Arrange - Start with a logged-in state
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === "token") return "existing-token";
      if (key === "user")
        return JSON.stringify({
          id: "123",
          email: "test@test.com",
          role: "admin",
        });
      return null;
    });

    render(
      <AuthProvider>
        <AuthTestComponent />
      </AuthProvider>
    );

    // Verify initial logged-in state
    await waitFor(() => {
      expect(screen.getByTestId("user")).not.toHaveTextContent("no-user");
      expect(screen.getByTestId("token")).not.toHaveTextContent("no-token");
    });

    // Act
    const logoutBtn = screen.getByTestId("logout-btn");
    fireEvent.click(logoutBtn);

    // Assert
    await waitFor(() => {
      expect(localStorageMock.removeItem).toHaveBeenCalledWith("token");
      expect(localStorageMock.removeItem).toHaveBeenCalledWith("user");
    });

    // Verify UI reflects the logged-out state
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("no-user");
      expect(screen.getByTestId("token")).toHaveTextContent("no-token");
    });
  });

  it("should initialize from localStorage", async () => {
    // Arrange
    const storedUser = { id: "123", email: "test@test.com", role: "admin" };
    const storedToken = "stored-jwt-token";

    localStorageMock.getItem.mockImplementation((key) => {
      if (key === "token") return storedToken;
      if (key === "user") return JSON.stringify(storedUser);
      return null;
    });

    // Act
    render(
      <AuthProvider>
        <AuthTestComponent />
      </AuthProvider>
    );

    // Assert
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent(
        JSON.stringify(storedUser)
      );
      expect(screen.getByTestId("token")).toHaveTextContent(storedToken);
    });
  });

  it("should handle malformed localStorage data", async () => {
    // Arrange
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === "token") return "valid-token";
      if (key === "user") return "invalid-json-data";
      return null;
    });

    // Act
    render(
      <AuthProvider>
        <AuthTestComponent />
      </AuthProvider>
    );

    // Assert - Should handle gracefully and not crash
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("no-user");
      expect(screen.getByTestId("token")).toHaveTextContent("no-token");
    });
  });

  it("should handle network errors during login", async () => {
    // Arrange
    mockFetch.mockRejectedValueOnce(new Error("Network error"));

    render(
      <AuthProvider>
        <AuthTestComponent />
      </AuthProvider>
    );

    // Act
    const loginBtn = screen.getByTestId("login-btn");
    fireEvent.click(loginBtn);

    // Assert
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalled();
    });

    // Verify state remains unchanged
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("no-user");
      expect(screen.getByTestId("token")).toHaveTextContent("no-token");
    });
  });
});
