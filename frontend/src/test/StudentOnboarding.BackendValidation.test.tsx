import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StudentOnboarding from "../components/StudentOnboarding";
import * as api from "../api";

// Mock the AuthContext to provide token
vi.mock("../AuthContext", () => ({
  useAuth: vi.fn(() => ({
    user: { id: "1", name: "Test User" },
    token: "test-token-123",
  })),
}));

// Mock the API module
vi.mock("../api", () => ({
  get: vi.fn(),
  post: vi.fn(),
}));

// Mock console methods to capture debug logs
const mockConsoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
const mockConsoleError = vi
  .spyOn(console, "error")
  .mockImplementation(() => {});

// Real-world data that's causing the issue
const realStandards = [
  { _id: "68b191fa7a23a0550f20b05d", name: "V" },
  { _id: "68b191f97a23a0550f20b054", name: "I" },
  { _id: "68b191f97a23a0550f20b055", name: "II" },
];

const realSections = [
  {
    _id: "68b191fc7a23a0550f20b090",
    name: "A",
    standard: { _id: "68b191fa7a23a0550f20b05d" },
  },
  {
    _id: "68b191fb7a23a0550f20b07e",
    name: "A",
    standard: { _id: "68b191f97a23a0550f20b054" },
  },
];

const defaultProps = {
  onComplete: vi.fn(),
  onBack: vi.fn(),
};

describe("StudentOnboarding - Backend Validation Analysis", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Setup API mocks with real data
    (api.get as any).mockImplementation((endpoint: string) => {
      if (endpoint === "/academic/standards")
        return Promise.resolve(realStandards);
      if (endpoint === "/academic/sections")
        return Promise.resolve(realSections);
      return Promise.resolve([]);
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Debugging Real Validation Errors", () => {
    it("should identify what backend is expecting vs what frontend sends", async () => {
      const user = userEvent.setup();

      // Create a detailed mock that captures the exact request
      let capturedRequest: any = null;
      (api.post as any).mockImplementation(
        async (endpoint: string, data: any) => {
          capturedRequest = { endpoint, data };

          // Simulate the actual backend validation error response
          const error = new Error("HTTP 400: Validation failed");
          error.name = "ValidationError";
          throw error;
        }
      );

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Admission Number/)).toBeInTheDocument();
      });

      // Fill form with exact same data that's failing in real app
      await user.type(screen.getByLabelText(/Admission Number/), "BP10001");
      await user.type(screen.getByLabelText(/Student Name/), "AKFKJSLD");

      const standardSelect = screen.getByRole("combobox", { name: /Standard/ });
      await user.selectOptions(standardSelect, "68b191fa7a23a0550f20b05d");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        expect(sectionSelect).not.toBeDisabled();
      });

      const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
      await user.selectOptions(sectionSelect, "68b191fc7a23a0550f20b090");

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      // Wait for the API call to be made
      await waitFor(() => {
        expect(capturedRequest).not.toBeNull();
      });

      // Log detailed information about what was sent
      console.log("=== FRONTEND SENT TO BACKEND ===");
      console.log("Endpoint:", capturedRequest.endpoint);
      console.log(
        "Data structure:",
        JSON.stringify(capturedRequest.data, null, 2)
      );
      console.log("Data types:");
      Object.keys(capturedRequest.data).forEach((key) => {
        console.log(
          `  ${key}: ${typeof capturedRequest.data[key]} (${
            capturedRequest.data[key]
          })`
        );
      });

      // Verify the exact structure that's being sent
      expect(capturedRequest.endpoint).toBe("/students");
      expect(capturedRequest.data).toEqual({
        admissionNo: "BP10001",
        name: "AKFKJSLD",
        standard: "68b191fa7a23a0550f20b05d",
        section: "68b191fc7a23a0550f20b090",
        active: true,
      });

      // Check data types
      expect(typeof capturedRequest.data.admissionNo).toBe("string");
      expect(typeof capturedRequest.data.name).toBe("string");
      expect(typeof capturedRequest.data.standard).toBe("string");
      expect(typeof capturedRequest.data.section).toBe("string");
      expect(typeof capturedRequest.data.active).toBe("boolean");
    });

    it("should test what happens with missing admission number", async () => {
      const user = userEvent.setup();

      let capturedRequest: any = null;
      (api.post as any).mockImplementation(
        async (endpoint: string, data: any) => {
          capturedRequest = { endpoint, data };

          // Simulate successful response when admission number is auto-generated
          return Promise.resolve({
            _id: "generated123",
            name: "Test Student",
            admissionNo: "auto-generated-123",
          });
        }
      );

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Admission Number/)).toBeInTheDocument();
      });

      // Leave admission number empty to test auto-generation
      const admissionInput = screen.getByLabelText(/Admission Number/);
      await user.clear(admissionInput);

      await user.type(screen.getByLabelText(/Student Name/), "Test Student");

      const standardSelect = screen.getByRole("combobox", { name: /Standard/ });
      await user.selectOptions(standardSelect, "68b191fa7a23a0550f20b05d");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        expect(sectionSelect).not.toBeDisabled();
      });

      const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
      await user.selectOptions(sectionSelect, "68b191fc7a23a0550f20b090");

      const submitButton = screen.getByRole("button", { name: /Add Student/ });

      // Form should still be invalid without admission number
      expect(submitButton).toBeDisabled();
    });

    it("should test ObjectId validation patterns", async () => {
      const user = userEvent.setup();

      // Test with various ObjectId patterns
      const testCases = [
        {
          name: "Valid ObjectId - 24 hex chars",
          standard: "68b191fa7a23a0550f20b05d",
          section: "68b191fc7a23a0550f20b090",
          shouldFail: false,
        },
        {
          name: "Invalid ObjectId - too short",
          standard: "123",
          section: "456",
          shouldFail: true,
        },
        {
          name: "Invalid ObjectId - not hex",
          standard: "68b191fa7a23a0550f20b05g", // 'g' is not hex
          section: "68b191fc7a23a0550f20b09z", // 'z' is not hex
          shouldFail: true,
        },
      ];

      for (const testCase of testCases) {
        vi.clearAllMocks();

        let capturedRequest: any = null;
        (api.post as any).mockImplementation(
          async (endpoint: string, data: any) => {
            capturedRequest = { endpoint, data };

            if (testCase.shouldFail) {
              const error = new Error(
                `HTTP 400: Invalid ObjectId format for ${testCase.name}`
              );
              error.name = "ValidationError";
              throw error;
            } else {
              return Promise.resolve({ _id: "success", name: "Test" });
            }
          }
        );

        // Mock custom standards/sections for this test case
        (api.get as any).mockImplementation((endpoint: string) => {
          if (endpoint === "/academic/standards")
            return Promise.resolve([
              { _id: testCase.standard, name: "Test Standard" },
            ]);
          if (endpoint === "/academic/sections")
            return Promise.resolve([
              {
                _id: testCase.section,
                name: "Test Section",
                standard: { _id: testCase.standard },
              },
            ]);
          return Promise.resolve([]);
        });

        const { unmount } = render(<StudentOnboarding {...defaultProps} />);

        await waitFor(() => {
          expect(screen.getByLabelText(/Admission Number/)).toBeInTheDocument();
        });

        await user.type(screen.getByLabelText(/Admission Number/), "TEST001");
        await user.type(screen.getByLabelText(/Student Name/), "Test Student");

        const standardSelect = screen.getByRole("combobox", {
          name: /Standard/,
        });
        await user.selectOptions(standardSelect, testCase.standard);

        await waitFor(() => {
          const sectionSelect = screen.getByRole("combobox", {
            name: /Section/,
          });
          expect(sectionSelect).not.toBeDisabled();
        });

        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, testCase.section);

        const submitButton = screen.getByRole("button", {
          name: /Add Student/,
        });
        await user.click(submitButton);

        await waitFor(() => {
          expect(capturedRequest).not.toBeNull();
        });

        console.log(`=== TEST CASE: ${testCase.name} ===`);
        console.log("Standard ID:", testCase.standard);
        console.log("Section ID:", testCase.section);
        console.log("Should fail:", testCase.shouldFail);

        if (testCase.shouldFail) {
          await waitFor(() => {
            expect(
              screen.getByText(/Invalid ObjectId format/)
            ).toBeInTheDocument();
          });
        } else {
          expect(defaultProps.onComplete).toHaveBeenCalled();
        }

        unmount();
      }
    });

    it("should test MongoDB validation error messages", async () => {
      const user = userEvent.setup();

      // Mock different types of MongoDB validation errors
      const validationErrors = [
        {
          name: "Missing required field validation",
          error: new Error("HTTP 400: Path `standard` is required."),
          mockData: { name: "Test", section: "68b191fc7a23a0550f20b090" }, // Missing standard
        },
        {
          name: "Invalid ObjectId validation",
          error: new Error(
            'HTTP 400: Cast to ObjectId failed for value "invalid" (type string) at path "standard"'
          ),
          mockData: {
            name: "Test",
            standard: "invalid",
            section: "68b191fc7a23a0550f20b090",
          },
        },
        {
          name: "Reference validation failure",
          error: new Error(
            "HTTP 400: Standard with id 68b191fa7a23a0550f20b05d does not exist"
          ),
          mockData: {
            name: "Test",
            standard: "68b191fa7a23a0550f20b05d",
            section: "68b191fc7a23a0550f20b090",
          },
        },
      ];

      for (const testError of validationErrors) {
        vi.clearAllMocks();

        (api.post as any).mockRejectedValue(testError.error);

        const { unmount } = render(<StudentOnboarding {...defaultProps} />);

        await waitFor(() => {
          expect(screen.getByLabelText(/Admission Number/)).toBeInTheDocument();
        });

        await user.type(screen.getByLabelText(/Admission Number/), "TEST001");
        await user.type(screen.getByLabelText(/Student Name/), "Test Student");

        const standardSelect = screen.getByRole("combobox", {
          name: /Standard/,
        });
        await user.selectOptions(standardSelect, "68b191fa7a23a0550f20b05d");

        await waitFor(() => {
          const sectionSelect = screen.getByRole("combobox", {
            name: /Section/,
          });
          expect(sectionSelect).not.toBeDisabled();
        });

        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, "68b191fc7a23a0550f20b090");

        const submitButton = screen.getByRole("button", {
          name: /Add Student/,
        });
        await user.click(submitButton);

        console.log(`=== ERROR TEST: ${testError.name} ===`);
        console.log("Error message:", testError.error.message);

        await waitFor(() => {
          expect(screen.getByText(testError.error.message)).toBeInTheDocument();
        });

        unmount();
      }
    });
  });
});
