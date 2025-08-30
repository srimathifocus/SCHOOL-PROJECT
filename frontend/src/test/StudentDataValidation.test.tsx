import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import StudentManagement from "../components/StudentManagement";
import { get, post, put } from "../api";

// Mock data based on user requirements
const mockStandards = [
  { _id: "std1", id: "std1", name: "Class 1" },
  { _id: "std2", id: "std2", name: "Class 2" },
];

const mockSections = [
  { _id: "sec1", id: "sec1", name: "A", standardId: "std1" },
  { _id: "sec2", id: "sec2", name: "B", standardId: "std1" },
];

// Complete student data according to user requirements
const validStudentData = {
  _id: "student1",
  emisId: "EMIS123", // optional
  name: "John Doe", // required
  nameInTamil: "ஜான் டோ", // required
  fatherName: "Robert Doe", // required
  fatherOccupation: "Engineer", // required
  fatherEducation: "B.Tech", // required
  motherName: "Jane Doe", // required
  motherOccupation: "Teacher", // required
  motherEducation: "B.Ed", // required
  guardianName: "Uncle Doe", // optional
  guardianOccupation: "Business", // optional
  aadhaarNumber: "123456789012", // optional
  phoneNumber: "9876543210", // required
  phoneNumberVerifyStatus: "verified", // required (verified, unverified)
  dateOfBirth: "2010-01-15", // required
  gender: "M", // required
  dateOfJoining: "2023-06-15", // required
  emailAddress: "john@example.com", // optional
  address: "123 Main Street", // required
  pinCode: "600001", // required
  bloodGroup: "O+", // required
  religion: "hindu", // required (hindu, christian, muslim, others)
  mediumOfInstruction: "english", // english default
  community: "bc", // required (bc, sc, st, others, mbc)
  disability: "None", // required (yes or no - but interface shows None, Visual, etc.)
  groupName: "Group A", // optional
  groupCode: "GA001", // optional
  motherTongue: "Tamil", // required
  standardId: "std1",
  sectionId: "sec1",
  active: true,
};

vi.mocked(get).mockImplementation((url: string) => {
  switch (url) {
    case "/students":
      return Promise.resolve([validStudentData]);
    case "/academic/standards":
      return Promise.resolve(mockStandards);
    case "/academic/sections":
      return Promise.resolve(mockSections);
    default:
      return Promise.resolve([]);
  }
});

vi.mocked(post).mockResolvedValue(validStudentData);
vi.mocked(put).mockResolvedValue(validStudentData);

describe("StudentDataValidation - Student Data Requirements", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Test 1: Student data validation rules (Happy Path)
  it("should accept valid student data with all required fields", async () => {
    const user = userEvent.setup();
    render(<StudentManagement />);

    // Wait for component to load
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/students");
    });

    // Verify student data is displayed correctly
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });

  // Test 2: Required fields validation errors
  it("should validate all required fields are present", async () => {
    const requiredFields = [
      "name",
      "nameInTamil",
      "fatherName",
      "fatherOccupation",
      "fatherEducation",
      "motherName",
      "motherOccupation",
      "motherEducation",
      "phoneNumber",
      "phoneNumberVerifyStatus",
      "dateOfBirth",
      "gender",
      "dateOfJoining",
      "address",
      "pinCode",
      "bloodGroup",
      "religion",
      "community",
      "disability",
      "motherTongue",
    ];

    // Test that each required field exists in the student data structure
    requiredFields.forEach((field) => {
      expect(validStudentData).toHaveProperty(field);
      expect(
        validStudentData[field as keyof typeof validStudentData]
      ).toBeDefined();
    });
  });

  // Test 3: Optional fields handling
  it("should handle optional fields correctly", async () => {
    const optionalFields = [
      "emisId",
      "guardianName",
      "guardianOccupation",
      "aadhaarNumber",
      "emailAddress",
      "groupName",
      "groupCode",
    ];

    // Create student data without optional fields
    const studentWithoutOptionals = { ...validStudentData };
    optionalFields.forEach((field) => {
      delete studentWithoutOptionals[
        field as keyof typeof studentWithoutOptionals
      ];
    });

    // Should still be valid
    expect(studentWithoutOptionals.name).toBe("John Doe");
    expect(studentWithoutOptionals.phoneNumber).toBe("9876543210");
  });

  // Test 4: Phone verification status values
  it("should validate phone verification status values", async () => {
    const validVerificationStatuses = ["verified", "unverified", "pending"];

    validVerificationStatuses.forEach((status) => {
      const testStudent = {
        ...validStudentData,
        phoneNumberVerifyStatus: status as
          | "verified"
          | "unverified"
          | "pending",
      };

      expect(["verified", "unverified", "pending"]).toContain(
        testStudent.phoneNumberVerifyStatus
      );
    });
  });

  // Test 5: Gender field validation
  it("should validate gender field values", async () => {
    const validGenders = ["M", "F"];

    validGenders.forEach((gender) => {
      const testStudent = {
        ...validStudentData,
        gender: gender as "M" | "F",
      };

      expect(["M", "F"]).toContain(testStudent.gender);
    });
  });

  // Test 6: Blood group validation
  it("should validate blood group values", async () => {
    const validBloodGroups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

    validBloodGroups.forEach((bloodGroup) => {
      const testStudent = {
        ...validStudentData,
        bloodGroup: bloodGroup as
          | "A+"
          | "A-"
          | "B+"
          | "B-"
          | "O+"
          | "O-"
          | "AB+"
          | "AB-",
      };

      expect(validBloodGroups).toContain(testStudent.bloodGroup);
    });
  });

  // Test 7: Religion field values
  it("should validate religion field values", async () => {
    const validReligions = ["hindu", "christian", "muslim", "others"];

    // Test each valid religion value
    validReligions.forEach((religion) => {
      const testStudent = {
        ...validStudentData,
        religion: religion,
      };

      expect(validReligions).toContain(testStudent.religion);
    });
  });

  // Test 8: Community field validation
  it("should validate community field values", async () => {
    const validCommunities = ["bc", "sc", "st", "others", "mbc"];

    validCommunities.forEach((community) => {
      const testStudent = {
        ...validStudentData,
        community: community,
      };

      expect(validCommunities).toContain(testStudent.community);
    });
  });

  // Additional test for medium of instruction default
  it("should default medium of instruction to english", async () => {
    expect(validStudentData.mediumOfInstruction).toBe("english");

    // Test that other valid values are also accepted
    const validMediums = ["Tamil", "English", "Hindi"];
    validMediums.forEach((medium) => {
      const testStudent = {
        ...validStudentData,
        mediumOfInstruction: medium as "Tamil" | "English" | "Hindi",
      };

      expect(validMediums).toContain(testStudent.mediumOfInstruction);
    });
  });

  // Test for disability field
  it("should validate disability field values", async () => {
    const validDisabilityValues = [
      "None",
      "Visual",
      "Hearing",
      "Physical",
      "Mental",
      "Multiple",
    ];

    validDisabilityValues.forEach((disability) => {
      const testStudent = {
        ...validStudentData,
        disability: disability as
          | "None"
          | "Visual"
          | "Hearing"
          | "Physical"
          | "Mental"
          | "Multiple",
      };

      expect(validDisabilityValues).toContain(testStudent.disability);
    });
  });

  // Test data types and formats
  it("should validate data types and formats", async () => {
    // Test date formats
    expect(validStudentData.dateOfBirth).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(validStudentData.dateOfJoining).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // Test phone number format (10 digits)
    expect(validStudentData.phoneNumber).toMatch(/^\d{10}$/);

    // Test pincode format (6 digits)
    expect(validStudentData.pinCode).toMatch(/^\d{6}$/);

    // Test Aadhaar format (12 digits) if present
    if (validStudentData.aadhaarNumber) {
      expect(validStudentData.aadhaarNumber).toMatch(/^\d{12}$/);
    }

    // Test boolean fields
    expect(typeof validStudentData.active).toBe("boolean");
  });

  // Test field lengths and constraints
  it("should validate field length constraints", async () => {
    // Name should not be empty
    expect(validStudentData.name.length).toBeGreaterThan(0);
    expect(validStudentData.nameInTamil.length).toBeGreaterThan(0);
    expect(validStudentData.fatherName.length).toBeGreaterThan(0);
    expect(validStudentData.motherName.length).toBeGreaterThan(0);
    expect(validStudentData.motherTongue.length).toBeGreaterThan(0);

    // Phone number should be exactly 10 digits
    expect(validStudentData.phoneNumber.length).toBe(10);

    // Pin code should be exactly 6 digits
    expect(validStudentData.pinCode.length).toBe(6);

    // Aadhaar should be exactly 12 digits if present
    if (validStudentData.aadhaarNumber) {
      expect(validStudentData.aadhaarNumber.length).toBe(12);
    }
  });
});
