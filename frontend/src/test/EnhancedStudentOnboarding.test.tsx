import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import EnhancedStudentOnboarding from "../components/EnhancedStudentOnboarding";
import * as api from "../api";

// Mock the API module
vi.mock("../api", () => ({
  get: vi.fn(),
  post: vi.fn(),
  uploadFile: vi.fn(),
}));

// Mock the AuthContext
vi.mock("../AuthContext", () => ({
  useAuth: () => ({
    token: "mock-token",
    user: { id: "user1" },
  }),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  ArrowLeft: () => <div>ArrowLeft</div>,
  Plus: () => <div>Plus</div>,
  Check: () => <div>Check</div>,
  Upload: () => <div>Upload</div>,
  Download: () => <div>Download</div>,
  FileText: () => <div>FileText</div>,
  AlertCircle: () => <div>AlertCircle</div>,
  CheckCircle: () => <div>CheckCircle</div>,
}));

// Mock fetch for file operations
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock URL.createObjectURL
global.URL.createObjectURL = vi.fn(() => "mock-url");
global.URL.revokeObjectURL = vi.fn();

describe("EnhancedStudentOnboarding", () => {
  const mockOnComplete = vi.fn();
  const mockOnBack = vi.fn();

  const mockStandards = [
    { _id: "std1", name: "I" },
    { _id: "std2", name: "II" },
    { _id: "std3", name: "LKG" },
  ];

  const mockSections = [
    { _id: "sec1", name: "A", standard: { _id: "std1" } },
    { _id: "sec2", name: "B", standard: { _id: "std1" } },
    { _id: "sec3", name: "A", standard: { _id: "std2" } },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as any).mockImplementation((path: string) => {
      if (path === "/academic/standards") {
        return Promise.resolve(mockStandards);
      }
      if (path === "/academic/sections") {
        return Promise.resolve(mockSections);
      }
      return Promise.resolve([]);
    });
  });

  it("should render with tab navigation", async () => {
    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    expect(screen.getByText("Manual Entry")).toBeInTheDocument();
    expect(screen.getByText("Bulk Import")).toBeInTheDocument();
  });

  it("should switch between tabs", async () => {
    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    // Should start on manual entry tab
    expect(screen.getByText("Student Information")).toBeInTheDocument();

    // Switch to import tab
    fireEvent.click(screen.getByText("Bulk Import"));

    await waitFor(() => {
      expect(screen.getByText("Bulk Import Students")).toBeInTheDocument();
    });
  });

  it("should handle file selection for import", async () => {
    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    // Switch to import tab
    fireEvent.click(screen.getByText("Bulk Import"));

    const file = new File(["test"], "test.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const fileInput = screen.getByRole("textbox", { hidden: true });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText(/Selected: test.xlsx/)).toBeInTheDocument();
    });
  });

  it("should validate file type on upload", async () => {
    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    // Switch to import tab
    fireEvent.click(screen.getByText("Bulk Import"));

    const file = new File(["test"], "test.txt", { type: "text/plain" });
    const fileInput = screen.getByRole("textbox", { hidden: true });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(
        screen.getByText("Please select a valid Excel file (.xlsx or .xls)")
      ).toBeInTheDocument();
    });
  });

  it("should handle template download", async () => {
    const mockBlob = new Blob(["template data"]);
    mockFetch.mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    });

    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    // Switch to import tab
    fireEvent.click(screen.getByText("Bulk Import"));

    const downloadButton = screen.getByText("Download Template");
    fireEvent.click(downloadButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/students/export?template=true"),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer mock-token",
          }),
        })
      );
    });
  });

  it("should handle file import", async () => {
    const mockImportResult = {
      success: true,
      message: "Import completed successfully",
      imported: 5,
      skipped: 1,
      errors: ["Row 2: Missing name"],
      students: [],
    };

    (api.uploadFile as any).mockResolvedValue(mockImportResult);

    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    // Switch to import tab
    fireEvent.click(screen.getByText("Bulk Import"));

    // Select file
    const file = new File(["test"], "test.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const fileInput = screen.getByRole("textbox", { hidden: true });
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Click import
    const importButton = screen.getByText("Import Students");
    fireEvent.click(importButton);

    await waitFor(() => {
      expect(api.uploadFile).toHaveBeenCalledWith("/students/import", file);
    });

    await waitFor(() => {
      expect(
        screen.getByText("Successfully imported 5 students!")
      ).toBeInTheDocument();
      expect(screen.getByText("Import Results")).toBeInTheDocument();
      expect(screen.getByText("5")).toBeInTheDocument(); // imported count
      expect(screen.getByText("1")).toBeInTheDocument(); // skipped count
    });
  });

  it("should export students", async () => {
    const mockBlob = new Blob(["student data"]);
    mockFetch.mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    });

    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    const exportButton = screen.getByText("Export All Students");
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/students/export"),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer mock-token",
          }),
        })
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("Students exported successfully!")
      ).toBeInTheDocument();
    });
  });

  it("should handle manual form submission", async () => {
    (api.post as any).mockResolvedValue({ _id: "student1", name: "John Doe" });

    render(
      <EnhancedStudentOnboarding
        onComplete={mockOnComplete}
        onBack={mockOnBack}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Student Onboarding")).toBeInTheDocument();
    });

    // Fill in the form
    fireEvent.change(screen.getByLabelText(/Admission Number/), {
      target: { value: "ADM001" },
    });
    fireEvent.change(screen.getByLabelText(/Student Name/), {
      target: { value: "John Doe" },
    });
    fireEvent.change(screen.getByLabelText(/Standard/), {
      target: { value: "std1" },
    });
    fireEvent.change(screen.getByLabelText(/Section/), {
      target: { value: "sec1" },
    });

    const submitButton = screen.getByRole("button", { name: /Add Student/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/students", {
        admissionNo: "ADM001",
        name: "John Doe",
        standard: "std1",
        section: "sec1",
      });
    });

    await waitFor(() => {
      expect(
        screen.getByText("Student added successfully!")
      ).toBeInTheDocument();
    });
  });
});
