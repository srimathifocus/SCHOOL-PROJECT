import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import StudentOnboarding from "../components/StudentOnboarding";
import * as api from "../api";

// Mock the API module
vi.mock("../api", () => ({
  get: vi.fn(),
  post: vi.fn(),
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
  AlertCircle: () => <div>AlertCircle</div>,
  CheckCircle: () => <div>CheckCircle</div>,
}));

describe("StudentOnboarding", () => {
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

  it("should render the component with all form fields", async () => {
    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(screen.getByText("Add New Student")).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/Admission Number/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Student Name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Standard/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Section/)).toBeInTheDocument();
  });

  it("should load standards and sections on mount", async () => {
    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/academic/standards");
      expect(api.get).toHaveBeenCalledWith("/academic/sections");
    });
  });

  it("should filter available sections based on selected standard", async () => {
    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(screen.getByText("Add New Student")).toBeInTheDocument();
    });

    // Select a standard
    const standardSelect = screen.getByLabelText(/Standard/);
    fireEvent.change(standardSelect, { target: { value: "std1" } });

    await waitFor(() => {
      const sectionSelect = screen.getByLabelText(/Section/);
      expect(sectionSelect).toBeEnabled();
    });
  });

  it("should validate required fields before submission", async () => {
    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(screen.getByText("Add New Student")).toBeInTheDocument();
    });

    const submitButton = screen.getByRole("button", { name: /Add Student/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText("Please fill in all required fields")
      ).toBeInTheDocument();
    });

    expect(api.post).not.toHaveBeenCalled();
  });

  it("should submit form with valid data", async () => {
    (api.post as any).mockResolvedValue({ _id: "student1", name: "John Doe" });

    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(screen.getByText("Add New Student")).toBeInTheDocument();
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

  it("should handle form submission errors", async () => {
    (api.post as any).mockRejectedValue(
      new Error("Admission number already exists")
    );

    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(screen.getByText("Add New Student")).toBeInTheDocument();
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
      expect(
        screen.getByText("Admission number already exists")
      ).toBeInTheDocument();
    });
  });

  it("should reset section when standard changes", async () => {
    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    await waitFor(() => {
      expect(screen.getByText("Add New Student")).toBeInTheDocument();
    });

    const standardSelect = screen.getByLabelText(/Standard/);
    const sectionSelect = screen.getByLabelText(/Section/);

    // Select standard and section
    fireEvent.change(standardSelect, { target: { value: "std1" } });
    fireEvent.change(sectionSelect, { target: { value: "sec1" } });

    // Change standard
    fireEvent.change(standardSelect, { target: { value: "std2" } });

    // Section should be reset
    expect((sectionSelect as HTMLSelectElement).value).toBe("");
  });

  it("should call onBack when back button is clicked", async () => {
    render(
      <StudentOnboarding onComplete={mockOnComplete} onBack={mockOnBack} />
    );

    const backButton = screen.getByRole("button", {
      name: /Back to Student Management/,
    });
    fireEvent.click(backButton);

    expect(mockOnBack).toHaveBeenCalled();
  });
});
