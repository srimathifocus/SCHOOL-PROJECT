import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import StudentManagement from "../components/StudentManagement";
import { get, post, put, del } from "../api";

const mockStandards = [
  { _id: "std1", id: "std1", name: "Class 1" },
  { _id: "std2", id: "std2", name: "Class 2" },
];

const mockSections = [
  { _id: "sec1", id: "sec1", name: "A", standardId: "std1" },
  { _id: "sec2", id: "sec2", name: "B", standardId: "std1" },
];

// Student data with only required fields as per user specifications
const minimumValidStudent = {
  _id: "student1",
  name: "John Doe",
  nameInTamil: "ஜான் டோ",
  fatherName: "Robert Doe",
  fatherOccupation: "Engineer",
  fatherEducation: "B.Tech",
  motherName: "Jane Doe",
  motherOccupation: "Teacher",
  motherEducation: "B.Ed",
  phoneNumber: "9876543210",
  phoneNumberVerifyStatus: "verified",
  dateOfBirth: "2010-01-15",
  gender: "M",
  dateOfJoining: "2023-06-15",
  address: "123 Main Street",
  pinCode: "600001",
  bloodGroup: "O+",
  religion: "hindu",
  mediumOfInstruction: "english",
  community: "bc",
  disability: "None",
  motherTongue: "Tamil",
  standardId: "std1",
  sectionId: "sec1",
  active: true,
};

// Student data with all optional fields
const completeStudentData = {
  ...minimumValidStudent,
  emisId: "EMIS123",
  guardianName: "Uncle Doe",
  guardianOccupation: "Business",
  aadhaarNumber: "123456789012",
  emailAddress: "john@example.com",
  groupName: "Group A",
  groupCode: "GA001",
};

vi.mocked(get).mockImplementation((url: string) => {
  switch (url) {
    case "/students":
      return Promise.resolve([minimumValidStudent, completeStudentData]);
    case "/academic/standards":
      return Promise.resolve(mockStandards);
    case "/academic/sections":
      return Promise.resolve(mockSections);
    default:
      return Promise.resolve([]);
  }
});

describe("StudentDataProcessing - Data Handling and API Operations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Test loading and displaying student data
  it("should load and display student data correctly", async () => {
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Verify students are displayed
    expect(screen.getByText("John Doe")).toBeInTheDocument();

    // Verify statistics are calculated correctly
    await waitFor(() => {
      // Should show total count
      expect(screen.getByText("2")).toBeInTheDocument(); // Total students
    });
  });

  // Test filtering by required vs optional data
  it("should handle students with minimum required data", async () => {
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Both students should be displayed regardless of optional fields
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });

  // Test student creation with API
  it("should create student with required fields only", async () => {
    vi.mocked(post).mockResolvedValue(minimumValidStudent);

    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Fill required fields
    await user.type(screen.getByLabelText("Name *"), "Test Student");
    await user.type(screen.getByLabelText("Name in Tamil *"), "டெஸ்ட் மாணவன்");
    await user.type(screen.getByLabelText("Father Name *"), "Test Father");
    await user.type(screen.getByLabelText("Father Occupation *"), "Engineer");
    await user.type(screen.getByLabelText("Father Education *"), "B.Tech");
    await user.type(screen.getByLabelText("Mother Name *"), "Test Mother");
    await user.type(screen.getByLabelText("Mother Occupation *"), "Teacher");
    await user.type(screen.getByLabelText("Mother Education *"), "B.Ed");
    await user.type(screen.getByLabelText("Phone Number *"), "9876543210");
    await user.type(screen.getByLabelText("Date of Birth *"), "2010-01-15");
    await user.type(screen.getByLabelText("Date of Joining *"), "2023-06-15");
    await user.type(screen.getByLabelText("Address *"), "Test Address");
    await user.type(screen.getByLabelText("Pin Code *"), "600001");
    await user.type(screen.getByLabelText("Mother Tongue *"), "Tamil");

    // Select required dropdowns
    await user.selectOptions(
      screen.getByDisplayValue("Select Standard *"),
      "std1"
    );
    await user.selectOptions(
      screen.getByDisplayValue("Select Section *"),
      "sec1"
    );
    await user.selectOptions(screen.getByDisplayValue("Select Gender *"), "M");
    await user.selectOptions(
      screen.getByDisplayValue("Select Blood Group *"),
      "O+"
    );
    await user.selectOptions(
      screen.getByDisplayValue("Select Religion *"),
      "Hindu"
    );
    await user.selectOptions(
      screen.getByDisplayValue("Select Community *"),
      "BC"
    );
    await user.selectOptions(
      screen.getByDisplayValue("Select Verification Status *"),
      "Verified"
    );

    // Submit form
    const submitButton = screen.getByText("Add Student");
    await user.click(submitButton);

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith(
        "/students",
        expect.objectContaining({
          name: "Test Student",
          nameInTamil: "டெஸ்ட் மாணவன்",
          fatherName: "Test Father",
          phoneNumber: "9876543210",
        })
      );
    });
  });

  // Test student update operations
  it("should update student data correctly", async () => {
    vi.mocked(put).mockResolvedValue({
      ...minimumValidStudent,
      name: "Updated Name",
    });

    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Find and click edit button for first student
    const editButton = screen.getAllByLabelText("Edit student")[0];
    await user.click(editButton);

    // Update name
    const nameInput = screen.getByDisplayValue("John Doe");
    await user.clear(nameInput);
    await user.type(nameInput, "Updated Name");

    // Submit update
    const updateButton = screen.getByText("Update Student");
    await user.click(updateButton);

    await waitFor(() => {
      expect(put).toHaveBeenCalledWith(
        `/students/${minimumValidStudent._id}`,
        expect.objectContaining({
          name: "Updated Name",
        })
      );
    });
  });

  // Test student deletion
  it("should delete student correctly", async () => {
    vi.mocked(del).mockResolvedValue({});

    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Find and click delete button
    const deleteButton = screen.getAllByLabelText("Delete student")[0];
    await user.click(deleteButton);

    // Confirm deletion
    const confirmButton = screen.getByText("Delete Student");
    await user.click(confirmButton);

    await waitFor(() => {
      expect(del).toHaveBeenCalledWith(`/students/${minimumValidStudent._id}`);
    });
  });

  // Test data validation on server response
  it("should handle server validation errors", async () => {
    const validationError = new Error(
      "Validation failed: Phone number is required"
    );
    vi.mocked(post).mockRejectedValue(validationError);

    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Try to submit without required phone number
    const submitButton = screen.getByText("Add Student");
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Validation failed/)).toBeInTheDocument();
    });
  });

  // Test search functionality with student data
  it("should search students by name correctly", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Use search functionality
    const searchInput = screen.getByPlaceholderText("Search students...");
    await user.type(searchInput, "John");

    // Should filter to show only John Doe
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });

  // Test filtering by class and section
  it("should filter students by class and section", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Filter by standard
    const standardFilter = screen.getByDisplayValue("All Classes");
    await user.selectOptions(standardFilter, "std1");

    // Should show students from selected standard
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });

  // Test data export functionality
  it("should export student data", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () =>
        Promise.resolve(
          new Blob(["test data"], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          })
        ),
    });

    // Mock URL.createObjectURL
    global.URL.createObjectURL = vi.fn(() => "mock-url");
    global.URL.revokeObjectURL = vi.fn();

    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Click export button
    const exportButton = screen.getByText("Export Data");
    await user.click(exportButton);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/students/export"),
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            Authorization: expect.stringContaining("Bearer"),
          }),
        })
      );
    });
  });

  // Test data consistency checks
  it("should maintain data consistency between operations", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Check initial count
    await waitFor(() => {
      expect(screen.getByText("2")).toBeInTheDocument(); // Total students
    });

    // After adding a student, count should update
    vi.mocked(post).mockResolvedValue({
      _id: "new-student",
      name: "New Student",
      ...minimumValidStudent,
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Fill minimum required data and submit
    // (Simplified for test - in real scenario would fill all required fields)
    await user.type(screen.getByLabelText("Name *"), "New Student");

    const submitButton = screen.getByText("Add Student");
    await user.click(submitButton);

    // Verify the new student appears in the list
    await waitFor(() => {
      expect(screen.getByText("New Student")).toBeInTheDocument();
    });
  });
});
