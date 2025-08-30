import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "../AuthContext";
import { post, setToken as setApiToken } from "../api";

// Mock the API module
vi.mock("../api", () => ({
  post: vi.fn(),
  setToken: vi.fn(),
  get: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}));

// Test component to use the auth context
const TestComponent = () => {
  const { user, token, login, logout } = useAuth();

  const handleLogin = () => {
    login("test@example.com", "password123");
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <div>
      <div data-testid="user">{user ? JSON.stringify(user) : "null"}</div>
      <div data-testid="token">{token || "null"}</div>
      <button onClick={handleLogin}>Login</button>
      <button onClick={handleLogout}>Logout</button>
    </div>
  );
};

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

describe("AuthContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should initialize with null user and token", () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId("user")).toHaveTextContent("null");
    expect(screen.getByTestId("token")).toHaveTextContent("null");
  });

  it("should restore session from localStorage on mount", () => {
    // Arrange
    const mockToken = "mock-jwt-token";
    const mockUser = { email: "test@example.com", role: "admin" };

    localStorageMock.getItem.mockImplementation((key) => {
      if (key === "token") return mockToken;
      if (key === "user") return JSON.stringify(mockUser);
      return null;
    });

    // Act
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Assert
    expect(screen.getByTestId("user")).toHaveTextContent(
      JSON.stringify(mockUser)
    );
    expect(screen.getByTestId("token")).toHaveTextContent(mockToken);
    expect(setApiToken).toHaveBeenCalledWith(mockToken);
  });

  it("should handle successful login", async () => {
    // Arrange
    const user = userEvent.setup();
    const mockResponse = {
      token: "new-jwt-token",
      role: "admin",
      email: "test@example.com",
    };

    vi.mocked(post).mockResolvedValue(mockResponse);

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Act
    const loginButton = screen.getByText("Login");
    await user.click(loginButton);

    // Assert
    await waitFor(() => {
      expect(post).toHaveBeenCalledWith("/auth/login", {
        email: "test@example.com",
        password: "password123",
      });
      expect(screen.getByTestId("token")).toHaveTextContent("new-jwt-token");
      expect(screen.getByTestId("user")).toHaveTextContent(
        JSON.stringify({
          email: "test@example.com",
          role: "admin",
        })
      );
      expect(setApiToken).toHaveBeenCalledWith("new-jwt-token");
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "token",
        "new-jwt-token"
      );
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "user",
        JSON.stringify({
          email: "test@example.com",
          role: "admin",
        })
      );
    });
  });

  it("should handle login failure", async () => {
    // Arrange
    const user = userEvent.setup();
    const mockError = new Error("Invalid credentials");

    vi.mocked(post).mockRejectedValue(mockError);

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Act & Assert
    const loginButton = screen.getByText("Login");
    await expect(user.click(loginButton)).rejects.toThrow(
      "Invalid credentials"
    );

    expect(screen.getByTestId("user")).toHaveTextContent("null");
    expect(screen.getByTestId("token")).toHaveTextContent("null");
  });

  it("should handle logout correctly", async () => {
    // Arrange
    const user = userEvent.setup();
    const mockToken = "existing-token";
    const mockUser = { email: "test@example.com", role: "admin" };

    localStorageMock.getItem.mockImplementation((key) => {
      if (key === "token") return mockToken;
      if (key === "user") return JSON.stringify(mockUser);
      return null;
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Verify initial state (logged in)
    expect(screen.getByTestId("user")).toHaveTextContent(
      JSON.stringify(mockUser)
    );
    expect(screen.getByTestId("token")).toHaveTextContent(mockToken);

    // Act
    const logoutButton = screen.getByText("Logout");
    await user.click(logoutButton);

    // Assert
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("null");
      expect(screen.getByTestId("token")).toHaveTextContent("null");
      expect(setApiToken).toHaveBeenCalledWith(null);
      expect(localStorageMock.removeItem).toHaveBeenCalledWith("token");
      expect(localStorageMock.removeItem).toHaveBeenCalledWith("user");
    });
  });

  it("should handle accounts role login", async () => {
    // Arrange
    const user = userEvent.setup();
    const mockResponse = {
      token: "accounts-jwt-token",
      role: "accounts",
      email: "accounts@example.com",
    };

    vi.mocked(post).mockResolvedValue(mockResponse);

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Act
    const loginButton = screen.getByText("Login");
    await user.click(loginButton);

    // Assert
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent(
        JSON.stringify({
          email: "accounts@example.com",
          role: "accounts",
        })
      );
    });
  });

  it("should throw error when useAuth is used outside AuthProvider", () => {
    // Arrange
    const TestComponentOutsideProvider = () => {
      useAuth(); // This should throw
      return <div>Test</div>;
    };

    // Act & Assert
    expect(() => {
      render(<TestComponentOutsideProvider />);
    }).toThrow("useAuth must be used within AuthProvider");
  });

  it("should handle partial localStorage corruption gracefully", () => {
    // Arrange - token exists but user data is corrupted
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === "token") return "some-token";
      if (key === "user") return "invalid-json";
      return null;
    });

    // Act - should not crash
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Assert - should initialize with default values due to corrupted user data
    expect(screen.getByTestId("user")).toHaveTextContent("null");
    expect(screen.getByTestId("token")).toHaveTextContent("null");
  });

  it("should update API token when login state changes", async () => {
    // Arrange
    const user = userEvent.setup();
    const mockResponse = {
      token: "test-token-123",
      role: "admin",
      email: "admin@test.com",
    };

    vi.mocked(post).mockResolvedValue(mockResponse);

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Act - Login
    const loginButton = screen.getByText("Login");
    await user.click(loginButton);

    await waitFor(() => {
      expect(setApiToken).toHaveBeenCalledWith("test-token-123");
    });

    // Act - Logout
    const logoutButton = screen.getByText("Logout");
    await user.click(logoutButton);

    await waitFor(() => {
      expect(setApiToken).toHaveBeenCalledWith(null);
    });
  });
});
