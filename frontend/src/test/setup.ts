import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock the API module
vi.mock("../api", () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}));

// Mock the AuthContext
vi.mock("../AuthContext", () => ({
  useAuth: vi.fn(() => ({
    user: { id: "1", name: "Test User" },
    token: "test-token",
  })),
}));
