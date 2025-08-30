import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import StudentManagement from "../components/StudentManagement";
import { get } from "../api";

// Mock data
const mockStandards = [
  { _id: "std1", id: "std1", name: "Class 1" },
  { _id: "std2", id: "std2", name: "Class 2" },
];

const mockSections = [
  { _id: "sec1", id: "sec1", name: "A", standardId: "std1" },
  { _id: "sec2", id: "sec2", name: "B", standardId: "std1" },
  { _id: "sec3", id: "sec3", name: "A", standardId: "std2" },
];

const mockFeeStructures = [
  {
    _id: "fee1",
    id: "fee1",
    standardId: "std1",
    tuitionFee: 5000,
    admissionFee: 1000,
    examFee: 500,
    developmentFee: 1500,
    miscFee: 300,
    total: 8300,
  },
  {
    _id: "fee2",
    id: "fee2",
    standardId: "std2",
    tuitionFee: 6000,
    admissionFee: 1200,
    examFee: 600,
    developmentFee: 1800,
    miscFee: 400,
    total: 10000,
  },
];

const mockBusRoutes = [
  {
    _id: "bus1",
    id: "bus1",
    name: "Route 1",
    fees: 2000,
    stops: ["Stop 1", "Stop 2"],
  },
  {
    _id: "bus2",
    id: "bus2",
    name: "Route 2",
    fees: 2500,
    stops: ["Stop 3", "Stop 4"],
  },
];

const mockStudents = [
  {
    _id: "student1",
    admissionNo: "ADM001",
    name: "John Doe",
    standardId: "std1",
    sectionId: "sec1",
    active: true,
  },
];

vi.mocked(get).mockImplementation((url: string) => {
  switch (url) {
    case "/students":
      return Promise.resolve(mockStudents);
    case "/academic/standards":
      return Promise.resolve(mockStandards);
    case "/academic/sections":
      return Promise.resolve(mockSections);
    case "/transport/routes":
      return Promise.resolve(mockBusRoutes);
    case "/fees/structure":
      return Promise.resolve(mockFeeStructures);
    default:
      return Promise.reject(new Error(`Unknown API endpoint: ${url}`));
  }
});

describe("StudentManagement - Fees Structure Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should load fees structure data on component mount", async () => {
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/fees/structure");
    });
  });

  it("should display fees structure when standard is selected", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    // Wait for data to load
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/fees/structure");
    });

    // Click add student button
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Select a standard
    const standardSelect = screen.getByDisplayValue("Select Standard *");
    await user.selectOptions(standardSelect, "std1");

    // Check if fees structure is displayed
    await waitFor(() => {
      expect(screen.getByText("Fee Structure")).toBeInTheDocument();
      expect(screen.getByText("Academic Fees")).toBeInTheDocument();
      expect(screen.getByText("Tuition Fee:")).toBeInTheDocument();
      expect(screen.getByText("₹5,000")).toBeInTheDocument();
    });
  });

  it("should update fees structure when different standard is selected", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    // Wait for data to load
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/fees/structure");
    });

    // Click add student button
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Select first standard
    const standardSelect = screen.getByDisplayValue("Select Standard *");
    await user.selectOptions(standardSelect, "std1");

    // Verify first standard fees
    await waitFor(() => {
      expect(screen.getByText("₹5,000")).toBeInTheDocument(); // tuition fee for std1
    });

    // Select second standard
    await user.selectOptions(standardSelect, "std2");

    // Verify second standard fees
    await waitFor(() => {
      expect(screen.getByText("₹6,000")).toBeInTheDocument(); // tuition fee for std2
    });
  });

  it('should show "Select a standard" message when no standard is selected', async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    // Wait for data to load
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/fees/structure");
    });

    // Click add student button
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Check that the default message is shown
    expect(
      screen.getByText("Select a standard to view fee structure")
    ).toBeInTheDocument();
  });

  it("should handle API errors gracefully", async () => {
    // Mock API error
    vi.mocked(get).mockRejectedValue(new Error("API Error"));

    render(<StudentManagement />);

    await waitFor(() => {
      expect(screen.getByText(/Failed to load data/)).toBeInTheDocument();
    });
  });

  it("should handle empty fees structure response", async () => {
    // Mock empty response
    vi.mocked(get).mockImplementation((url: string) => {
      switch (url) {
        case "/students":
          return Promise.resolve([]);
        case "/academic/standards":
          return Promise.resolve(mockStandards);
        case "/academic/sections":
          return Promise.resolve(mockSections);
        case "/transport/routes":
          return Promise.resolve(mockBusRoutes);
        case "/fees/structure":
          return Promise.resolve([]); // Empty fees structure
        default:
          return Promise.reject(new Error(`Unknown API endpoint: ${url}`));
      }
    });

    const user = userEvent.setup();
    render(<StudentManagement />);

    // Wait for data to load
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/fees/structure");
    });

    // Click add student button
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Select a standard
    const standardSelect = screen.getByDisplayValue("Select Standard *");
    await user.selectOptions(standardSelect, "std1");

    // Should still show the default message since no fees found
    expect(
      screen.getByText("Select a standard to view fee structure")
    ).toBeInTheDocument();
  });

  it("should calculate total fees correctly including bus fees", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    // Wait for data to load
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/fees/structure");
    });

    // Click add student button
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Select standard and bus route
    const standardSelect = screen.getByDisplayValue("Select Standard *");
    await user.selectOptions(standardSelect, "std1");

    const busSelect = screen.getByDisplayValue("Select Bus Route (Optional)");
    await user.selectOptions(busSelect, "bus1");

    // Wait for fees to update
    await waitFor(() => {
      expect(screen.getByText("Academic Fees")).toBeInTheDocument();
      expect(screen.getByText("Bus Fee")).toBeInTheDocument();
      expect(screen.getByText("₹8,300")).toBeInTheDocument(); // academic fees
      expect(screen.getByText("₹2,000")).toBeInTheDocument(); // bus fees
      expect(screen.getByText("₹10,300")).toBeInTheDocument(); // total fees
    });
  });
});
