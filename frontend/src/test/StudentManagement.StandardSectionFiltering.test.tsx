import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import StudentManagement from "../components/StudentManagement";
import { useAuth } from "../AuthContext";
import { get } from "../api";

// Mock the API module
vi.mock("../api", () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
  API_BASE: "http://localhost:3000/api",
}));

// Mock the AuthContext
vi.mock("../AuthContext", () => ({
  useAuth: vi.fn(),
}));

// Mock data
const mockStandards = [
  { _id: "std1", id: "std1", name: "Class I" },
  { _id: "std2", id: "std2", name: "Class II" },
  { _id: "std3", id: "std3", name: "Class III" },
];

const mockSections = [
  { _id: "sec1", id: "sec1", name: "A", standardId: "std1" },
  { _id: "sec2", id: "sec2", name: "B", standardId: "std1" },
  { _id: "sec3", id: "sec3", name: "A", standardId: "std2" },
  { _id: "sec4", id: "sec4", name: "B", standardId: "std2" },
  { _id: "sec5", id: "sec5", name: "A", standardId: "std3" },
  { _id: "sec6", id: "sec6", name: "B", standardId: "std3" },
  { _id: "sec7", id: "sec7", name: "C", standardId: "std3" },
];

const mockStudents = [
  {
    _id: "student1",
    admissionNo: "ADM001",
    name: "John Doe",
    standardId: "std1",
    sectionId: "sec1",
    active: true,
    fatherName: "John Sr.",
    rollNo: "1",
  },
  {
    _id: "student2",
    admissionNo: "ADM002",
    name: "Jane Smith",
    standardId: "std1",
    sectionId: "sec2",
    active: true,
    fatherName: "Robert Smith",
    rollNo: "2",
  },
  {
    _id: "student3",
    admissionNo: "ADM003",
    name: "Mike Johnson",
    standardId: "std2",
    sectionId: "sec3",
    active: true,
    fatherName: "Mike Sr.",
    rollNo: "3",
  },
  {
    _id: "student4",
    admissionNo: "ADM004",
    name: "Sarah Wilson",
    standardId: "std2",
    sectionId: "sec4",
    active: true,
    fatherName: "Tom Wilson",
    rollNo: "4",
  },
  {
    _id: "student5",
    admissionNo: "ADM005",
    name: "David Brown",
    standardId: "std3",
    sectionId: "sec5",
    active: true,
    fatherName: "David Sr.",
    rollNo: "5",
  },
];

describe("StudentManagement - Standard and Section Filtering", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock useAuth to return authenticated user
    vi.mocked(useAuth).mockReturnValue({
      user: { id: "1", name: "Test User", role: "admin" },
      token: "test-token",
      login: vi.fn(),
      logout: vi.fn(),
    });

    // Mock API responses
    vi.mocked(get).mockImplementation((url: string) => {
      switch (url) {
        case "/students":
          return Promise.resolve(mockStudents);
        case "/academic/standards":
          return Promise.resolve(mockStandards);
        case "/academic/sections":
          return Promise.resolve(mockSections);
        default:
          return Promise.reject(new Error(`Unknown API endpoint: ${url}`));
      }
    });
  });

  it("should display all classes initially", async () => {
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText("Class I")).toBeInTheDocument();
      expect(screen.getByText("Class II")).toBeInTheDocument();
      expect(screen.getByText("Class III")).toBeInTheDocument();
    });

    // Should show correct number of sections for each class
    expect(screen.getByText("2 Sections")).toBeInTheDocument(); // Class I and II
    expect(screen.getByText("3 Sections")).toBeInTheDocument(); // Class III
  });

  it("should show instruction message when no standard is selected", async () => {
    render(<StudentManagement />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Select a class above to view its sections and students"
        )
      ).toBeInTheDocument();
    });
  });

  it("should highlight selected class and show its sections", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText("Class I")).toBeInTheDocument();
    });

    // Click on Class I
    const classButton = screen.getByText("Class I").closest("div");
    await user.click(classButton!);

    // Should show Class I sections
    await waitFor(() => {
      expect(screen.getByText("Class I Sections")).toBeInTheDocument();
      expect(screen.getByText("Section A")).toBeInTheDocument();
      expect(screen.getByText("Section B")).toBeInTheDocument();
    });

    // Should show correct student counts
    expect(screen.getByText("1 Students")).toBeInTheDocument(); // Section A has 1 student
    expect(screen.getByText("1 Students")).toBeInTheDocument(); // Section B has 1 student

    // Instruction message should be hidden
    expect(
      screen.queryByText(
        "Select a class above to view its sections and students"
      )
    ).not.toBeInTheDocument();
  });

  it("should filter students by selected standard in dropdown", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
      expect(screen.getByText("Jane Smith")).toBeInTheDocument();
      expect(screen.getByText("Mike Johnson")).toBeInTheDocument();
    });

    // Select Class I from dropdown
    const standardSelect = screen.getByDisplayValue("All Classes");
    await user.selectOptions(standardSelect, "std1");

    // Should only show students from Class I
    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
      expect(screen.getByText("Jane Smith")).toBeInTheDocument();
      expect(screen.queryByText("Mike Johnson")).not.toBeInTheDocument();
      expect(screen.queryByText("Sarah Wilson")).not.toBeInTheDocument();
      expect(screen.queryByText("David Brown")).not.toBeInTheDocument();
    });
  });

  it("should enable and populate section dropdown when standard is selected", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("All Classes")).toBeInTheDocument();
    });

    const sectionSelect = screen.getByDisplayValue("All Sections");

    // Section dropdown should be disabled initially
    expect(sectionSelect).toBeDisabled();

    // Select Class I from standard dropdown
    const standardSelect = screen.getByDisplayValue("All Classes");
    await user.selectOptions(standardSelect, "std1");

    // Section dropdown should now be enabled and populated
    await waitFor(() => {
      expect(sectionSelect).not.toBeDisabled();
    });

    // Open section dropdown to check options
    await user.click(sectionSelect);
    expect(screen.getByText("Section A")).toBeInTheDocument();
    expect(screen.getByText("Section B")).toBeInTheDocument();
  });

  it("should filter students by both standard and section", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });

    // Select Class I from standard dropdown
    const standardSelect = screen.getByDisplayValue("All Classes");
    await user.selectOptions(standardSelect, "std1");

    // Select Section A from section dropdown
    const sectionSelect = screen.getByDisplayValue("All Sections");
    await user.selectOptions(sectionSelect, "sec1");

    // Should only show John Doe (Class I, Section A)
    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
      expect(screen.queryByText("Jane Smith")).not.toBeInTheDocument();
      expect(screen.queryByText("Mike Johnson")).not.toBeInTheDocument();
    });
  });

  it("should reset section when standard changes", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("All Classes")).toBeInTheDocument();
    });

    // Select Class I and Section A
    const standardSelect = screen.getByDisplayValue("All Classes");
    await user.selectOptions(standardSelect, "std1");

    const sectionSelect = screen.getByDisplayValue("All Sections");
    await user.selectOptions(sectionSelect, "sec1");

    // Change to Class II
    await user.selectOptions(standardSelect, "std2");

    // Section should reset to "All Sections"
    await waitFor(() => {
      expect(sectionSelect).toHaveValue("");
    });
  });

  it("should show clear filters button when filters are applied", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("All Classes")).toBeInTheDocument();
    });

    // Initially no clear button
    expect(screen.queryByText("Clear Filters")).not.toBeInTheDocument();

    // Select a standard
    const standardSelect = screen.getByDisplayValue("All Classes");
    await user.selectOptions(standardSelect, "std1");

    // Clear button should appear
    await waitFor(() => {
      expect(screen.getByText("Clear Filters")).toBeInTheDocument();
    });

    // Click clear filters
    const clearButton = screen.getByText("Clear Filters");
    await user.click(clearButton);

    // Filters should be cleared
    await waitFor(() => {
      expect(standardSelect).toHaveValue("");
      expect(screen.getByDisplayValue("All Sections")).toHaveValue("");
      expect(screen.queryByText("Clear Filters")).not.toBeInTheDocument();
    });
  });

  it("should highlight selected section when clicked", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText("Class I")).toBeInTheDocument();
    });

    // Click on Class I to show sections
    const classButton = screen.getByText("Class I").closest("div");
    await user.click(classButton!);

    await waitFor(() => {
      expect(screen.getByText("Section A")).toBeInTheDocument();
    });

    // Click on Section A
    const sectionButton = screen.getByText("Section A").closest("div");
    await user.click(sectionButton!);

    // Section should be highlighted (has green colors when selected)
    expect(sectionButton).toHaveClass("border-green-500", "bg-green-50");

    // Click again to deselect
    await user.click(sectionButton!);

    // Section should no longer be highlighted
    expect(sectionButton).not.toHaveClass("border-green-500", "bg-green-50");
  });

  it("should handle empty data gracefully", async () => {
    // Mock empty responses
    vi.mocked(get).mockImplementation((url: string) => {
      switch (url) {
        case "/students":
          return Promise.resolve([]);
        case "/academic/standards":
          return Promise.resolve([]);
        case "/academic/sections":
          return Promise.resolve([]);
        default:
          return Promise.reject(new Error(`Unknown API endpoint: ${url}`));
      }
    });

    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText("No classes found")).toBeInTheDocument();
    });

    // Should not show instruction message when no classes exist
    expect(
      screen.queryByText(
        "Select a class above to view its sections and students"
      )
    ).not.toBeInTheDocument();
  });
});
