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

const mockStandards = [
  { _id: "68b191f97a23a0550f20b054", name: "I" },
  { _id: "68b191f97a23a0550f20b055", name: "II" },
  { _id: "68b191f97a23a0550f20b056", name: "LKG" },
];

const mockSections = [
  {
    _id: "68b191fb7a23a0550f20b07e",
    name: "A",
    standard: { _id: "68b191f97a23a0550f20b054" },
  },
  {
    _id: "68b191fb7a23a0550f20b07f",
    name: "B",
    standard: { _id: "68b191f97a23a0550f20b054" },
  },
  {
    _id: "68b191fb7a23a0550f20b080",
    name: "A",
    standard: { _id: "68b191f97a23a0550f20b055" },
  },
];

const defaultProps = {
  onComplete: vi.fn(),
  onBack: vi.fn(),
};

describe("StudentOnboarding - Validation Error Scenarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Setup default API mocks for standards and sections
    (api.get as any).mockImplementation((endpoint: string) => {
      if (endpoint === "/academic/standards")
        return Promise.resolve(mockStandards);
      if (endpoint === "/academic/sections")
        return Promise.resolve(mockSections);
      return Promise.resolve([]);
    });

    // Default successful post response
    (api.post as any).mockResolvedValue({
      _id: "student123",
      name: "Test Student",
      admissionNo: "AD10001",
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Happy Path", () => {
    it("should successfully submit student with valid data", async () => {
      const user = userEvent.setup();
      render(<StudentOnboarding {...defaultProps} />);

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument(); // admission number input
      });

      // Fill out the form with valid data
      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "SRIMATHI");

      // Select standard
      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      // Wait for sections to be filtered and select section
      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        expect(sectionSelect).not.toBeDisabled();
      });

      const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
      await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");

      // Submit the form
      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await waitFor(() => {
        expect(submitButton).not.toBeDisabled();
      });

      await user.click(submitButton);

      // Verify the API call was made with correct data structure
      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith("/students", {
          admissionNo: "AD10001",
          name: "SRIMATHI",
          standard: "68b191f97a23a0550f20b054",
          section: "68b191fb7a23a0550f20b07e",
          active: true,
        });
      });

      expect(defaultProps.onComplete).toHaveBeenCalled();
    });
  });

  describe("Exception Handling", () => {
    it("should handle API 400 validation errors properly", async () => {
      const user = userEvent.setup();

      // Mock API to return 400 validation error
      const validationError = new Error("HTTP 400: Validation failed");
      validationError.name = "ValidationError";
      (api.post as any).mockRejectedValue(validationError);

      render(<StudentOnboarding {...defaultProps} />);

      // Fill form and submit
      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "SRIMATHI");

      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        expect(sectionSelect).not.toBeDisabled();
      });

      const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
      await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      // Verify error is displayed
      await waitFor(() => {
        expect(
          screen.getByText("HTTP 400: Validation failed")
        ).toBeInTheDocument();
      });

      // Verify error is logged
      expect(mockConsoleError).toHaveBeenCalledWith(
        "Failed to create student:",
        validationError
      );

      // Verify onComplete was not called
      expect(defaultProps.onComplete).not.toHaveBeenCalled();
    });

    it("should handle network timeout errors", async () => {
      const user = userEvent.setup();

      // Mock network timeout
      const timeoutError = new Error("Network request timed out");
      timeoutError.name = "TimeoutError";
      (api.post as any).mockRejectedValue(timeoutError);

      render(<StudentOnboarding {...defaultProps} />);

      // Fill and submit form
      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "SRIMATHI");

      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");
      });

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      // Verify error handling
      await waitFor(() => {
        expect(
          screen.getByText("Network request timed out")
        ).toBeInTheDocument();
      });
    });
  });

  describe("Input Verification", () => {
    it("should handle invalid ObjectId format in standard", async () => {
      const user = userEvent.setup();

      // Mock standards with invalid ObjectId
      const invalidStandards = [
        { _id: "invalid-id", name: "I" },
        { _id: "68b191f97a23a0550f20b054", name: "II" },
      ];

      (api.get as any).mockImplementation((endpoint: string) => {
        if (endpoint === "/academic/standards")
          return Promise.resolve(invalidStandards);
        if (endpoint === "/academic/sections")
          return Promise.resolve(mockSections);
        return Promise.resolve([]);
      });

      // Mock API to return validation error for invalid ObjectId
      const objectIdError = new Error("HTTP 400: Invalid ObjectId format");
      (api.post as any).mockRejectedValue(objectIdError);

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "SRIMATHI");

      // Select the invalid standard
      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "invalid-id");

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      // Verify error handling
      await waitFor(() => {
        expect(
          screen.getByText("HTTP 400: Invalid ObjectId format")
        ).toBeInTheDocument();
      });
    });

    it("should handle duplicate admission number error", async () => {
      const user = userEvent.setup();

      // Mock API to return duplicate admission number error
      const duplicateError = new Error(
        "HTTP 400: Admission number already exists"
      );
      (api.post as any).mockRejectedValue(duplicateError);

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      // Use existing admission number
      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(
        screen.getByLabelText(/Student Name/),
        "Duplicate Student"
      );

      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");
      });

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText("HTTP 400: Admission number already exists")
        ).toBeInTheDocument();
      });
    });

    it("should validate missing required fields", async () => {
      const user = userEvent.setup();

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      // Try to submit without filling required fields
      const submitButton = screen.getByRole("button", { name: /Add Student/ });

      // Button should be disabled when form is invalid
      expect(submitButton).toBeDisabled();

      // Fill only admission number
      await user.type(screen.getByDisplayValue(""), "AD10001");
      expect(submitButton).toBeDisabled();

      // Fill name
      await user.type(screen.getByLabelText(/Student Name/), "Test Student");
      expect(submitButton).toBeDisabled();

      // Select standard
      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");
      expect(submitButton).toBeDisabled();

      // Select section - now form should be valid
      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        expect(sectionSelect).not.toBeDisabled();
      });

      const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
      await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");

      await waitFor(() => {
        expect(submitButton).not.toBeDisabled();
      });
    });

    it("should handle invalid standard ID (non-existent)", async () => {
      const user = userEvent.setup();

      // Mock API to return error for non-existent standard
      const notFoundError = new Error("HTTP 400: Standard not found");
      (api.post as any).mockRejectedValue(notFoundError);

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "Test Student");

      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");
      });

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText("HTTP 400: Standard not found")
        ).toBeInTheDocument();
      });
    });

    it("should handle invalid section ID (non-existent)", async () => {
      const user = userEvent.setup();

      // Mock API to return error for non-existent section
      const notFoundError = new Error("HTTP 400: Section not found");
      (api.post as any).mockRejectedValue(notFoundError);

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "Test Student");

      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");
      });

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText("HTTP 400: Section not found")
        ).toBeInTheDocument();
      });
    });
  });

  describe("Debug Information", () => {
    it("should log submitted data for debugging", async () => {
      const user = userEvent.setup();

      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      await user.type(screen.getByDisplayValue(""), "AD10001");
      await user.type(screen.getByLabelText(/Student Name/), "SRIMATHI");

      const standardSelect = screen.getByDisplayValue("");
      await user.selectOptions(standardSelect, "68b191f97a23a0550f20b054");

      await waitFor(() => {
        const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
        await user.selectOptions(sectionSelect, "68b191fb7a23a0550f20b07e");
      });

      const submitButton = screen.getByRole("button", { name: /Add Student/ });
      await user.click(submitButton);

      // Verify debug logging
      await waitFor(() => {
        expect(mockConsoleLog).toHaveBeenCalledWith(
          "Sending student data:",
          JSON.stringify(
            {
              admissionNo: "AD10001",
              name: "SRIMATHI",
              standard: "68b191f97a23a0550f20b054",
              section: "68b191fb7a23a0550f20b07e",
              active: true,
            },
            null,
            2
          )
        );
      });
    });

    it("should verify section filtering works correctly", async () => {
      render(<StudentOnboarding {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByDisplayValue("")).toBeInTheDocument();
      });

      // Initially, section should be disabled
      const sectionSelect = screen.getByRole("combobox", { name: /Section/ });
      expect(sectionSelect).toBeDisabled();
      expect(
        screen.getByText("Please select a standard first")
      ).toBeInTheDocument();

      // Select a standard
      const standardSelect = screen.getByDisplayValue("");
      fireEvent.change(standardSelect, {
        target: { value: "68b191f97a23a0550f20b054" },
      });

      // Section should now be enabled and show filtered options
      await waitFor(() => {
        expect(sectionSelect).not.toBeDisabled();
      });

      // Verify only sections for the selected standard are available
      const sectionOptions = sectionSelect.querySelectorAll("option");
      const validOptions = Array.from(sectionOptions).filter(
        (option) => option.getAttribute("value") !== ""
      );

      expect(validOptions).toHaveLength(2); // Should have 2 sections for standard 68b191f97a23a0550f20b054
    });
  });
});
