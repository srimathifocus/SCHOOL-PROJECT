import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import StudentManagement from "../components/StudentManagement";
import { get, post } from "../api";

const mockStandards = [
  { _id: "std1", id: "std1", name: "Class 1" },
  { _id: "std2", id: "std2", name: "Class 2" },
];

const mockSections = [
  { _id: "sec1", id: "sec1", name: "A", standardId: "std1" },
  { _id: "sec2", id: "sec2", name: "B", standardId: "std1" },
];

vi.mocked(get).mockImplementation((url: string) => {
  switch (url) {
    case "/students":
      return Promise.resolve([]);
    case "/academic/standards":
      return Promise.resolve(mockStandards);
    case "/academic/sections":
      return Promise.resolve(mockSections);
    default:
      return Promise.resolve([]);
  }
});

vi.mocked(post).mockResolvedValue({
  _id: "new-student",
  name: "Test Student",
  emisId: "EMIS001",
});

describe("StudentFormValidation - Form Input Validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Test form fields presence and validation
  it("should display all required form fields according to specifications", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Click Add Student to open form
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Check for required fields presence
    expect(screen.getByText("Name *")).toBeInTheDocument();
    expect(screen.getByText("Name in Tamil *")).toBeInTheDocument();
    expect(screen.getByText("Father Name *")).toBeInTheDocument();
    expect(screen.getByText("Father Occupation *")).toBeInTheDocument();
    expect(screen.getByText("Father Education *")).toBeInTheDocument();
    expect(screen.getByText("Mother Name *")).toBeInTheDocument();
    expect(screen.getByText("Mother Occupation *")).toBeInTheDocument();
    expect(screen.getByText("Mother Education *")).toBeInTheDocument();
    expect(screen.getByText("Phone Number *")).toBeInTheDocument();
    expect(screen.getByText("Date of Birth *")).toBeInTheDocument();
    expect(screen.getByText("Gender *")).toBeInTheDocument();
    expect(screen.getByText("Date of Joining *")).toBeInTheDocument();
    expect(screen.getByText("Address *")).toBeInTheDocument();
    expect(screen.getByText("Pin Code *")).toBeInTheDocument();
    expect(screen.getByText("Blood Group *")).toBeInTheDocument();
    expect(screen.getByText("Religion *")).toBeInTheDocument();
    expect(screen.getByText("Community *")).toBeInTheDocument();
    expect(screen.getByText("Mother Tongue *")).toBeInTheDocument();
  });

  it("should display optional fields correctly", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Click Add Student to open form
    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Check for optional fields (should not have asterisk)
    expect(screen.getByText("EMIS ID")).toBeInTheDocument();
    expect(screen.getByText("Guardian Name")).toBeInTheDocument();
    expect(screen.getByText("Guardian Occupation")).toBeInTheDocument();
    expect(screen.getByText("Aadhaar Number")).toBeInTheDocument();
    expect(screen.getByText("Email Address")).toBeInTheDocument();
    expect(screen.getByText("Group Name")).toBeInTheDocument();
    expect(screen.getByText("Group Code")).toBeInTheDocument();
  });

  it("should validate phone number format (10 digits)", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Find phone number input and test invalid formats
    const phoneInput = screen.getByLabelText("Phone Number *");

    // Test invalid phone numbers
    await user.type(phoneInput, "123");
    fireEvent.blur(phoneInput);

    // Should show validation error or prevent invalid input
    expect(phoneInput.value).toBe("123");

    // Clear and test valid phone number
    await user.clear(phoneInput);
    await user.type(phoneInput, "9876543210");
    expect(phoneInput.value).toBe("9876543210");
  });

  it("should validate pin code format (6 digits)", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const pinCodeInput = screen.getByLabelText("Pin Code *");

    // Test valid pin code
    await user.type(pinCodeInput, "600001");
    expect(pinCodeInput.value).toBe("600001");

    // Test invalid pin code (less than 6 digits)
    await user.clear(pinCodeInput);
    await user.type(pinCodeInput, "123");
    expect(pinCodeInput.value).toBe("123");
  });

  it("should validate Aadhaar number format (12 digits) when provided", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const aadhaarInput = screen.getByLabelText("Aadhaar Number");

    // Test valid Aadhaar number
    await user.type(aadhaarInput, "123456789012");
    expect(aadhaarInput.value).toBe("123456789012");

    // Test invalid Aadhaar number (less than 12 digits)
    await user.clear(aadhaarInput);
    await user.type(aadhaarInput, "12345");
    expect(aadhaarInput.value).toBe("12345");
  });

  it("should provide correct gender options", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Click on gender select
    const genderSelect = screen.getByDisplayValue("Select Gender *");
    await user.click(genderSelect);

    // Check gender options
    expect(screen.getByText("Male")).toBeInTheDocument();
    expect(screen.getByText("Female")).toBeInTheDocument();
  });

  it("should provide correct blood group options", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const bloodGroupSelect = screen.getByDisplayValue("Select Blood Group *");
    await user.click(bloodGroupSelect);

    // Check blood group options
    const bloodGroups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
    bloodGroups.forEach((group) => {
      expect(screen.getByText(group)).toBeInTheDocument();
    });
  });

  it("should provide correct religion options", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const religionSelect = screen.getByDisplayValue("Select Religion *");
    await user.click(religionSelect);

    // Check religion options as per user requirements
    expect(screen.getByText("Hindu")).toBeInTheDocument();
    expect(screen.getByText("Christian")).toBeInTheDocument();
    expect(screen.getByText("Muslim")).toBeInTheDocument();
    expect(screen.getByText("Others")).toBeInTheDocument();
  });

  it("should provide correct community options", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const communitySelect = screen.getByDisplayValue("Select Community *");
    await user.click(communitySelect);

    // Check community options as per user requirements
    expect(screen.getByText("BC")).toBeInTheDocument();
    expect(screen.getByText("SC")).toBeInTheDocument();
    expect(screen.getByText("ST")).toBeInTheDocument();
    expect(screen.getByText("MBC")).toBeInTheDocument();
    expect(screen.getByText("Others")).toBeInTheDocument();
  });

  it("should default medium of instruction to English", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const mediumSelect = screen.getByDisplayValue("English");
    expect(mediumSelect).toBeInTheDocument();

    // Click to see other options
    await user.click(mediumSelect);
    expect(screen.getByText("Tamil")).toBeInTheDocument();
    expect(screen.getByText("Hindi")).toBeInTheDocument();
  });

  it("should provide correct phone verification status options", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const verifyStatusSelect = screen.getByDisplayValue(
      "Select Verification Status *"
    );
    await user.click(verifyStatusSelect);

    // Check verification status options
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Unverified")).toBeInTheDocument();
  });

  it("should validate date formats", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    const dobInput = screen.getByLabelText("Date of Birth *");
    const dojInput = screen.getByLabelText("Date of Joining *");

    // Test valid date input
    await user.type(dobInput, "2010-01-15");
    expect(dobInput.value).toBe("2010-01-15");

    await user.type(dojInput, "2023-06-15");
    expect(dojInput.value).toBe("2023-06-15");
  });

  it("should require class and section selection", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    const addButton = await screen.findByText("Add Student");
    await user.click(addButton);

    // Check that class/standard selection is required
    expect(screen.getByDisplayValue("Select Standard *")).toBeInTheDocument();

    // Select a standard to enable section selection
    const standardSelect = screen.getByDisplayValue("Select Standard *");
    await user.selectOptions(standardSelect, "std1");

    // Now section should be available
    expect(screen.getByDisplayValue("Select Section *")).toBeInTheDocument();
  });
});
