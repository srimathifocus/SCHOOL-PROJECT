import AcademicYear from '../models/AcademicYear.js';

// Get all academic years
export const getAllAcademicYears = async (req, res) => {
  try {
    const academicYears = await AcademicYear.find()
      .sort({ startDate: -1 });
    
    res.json(academicYears);
  } catch (error) {
    console.error('Error fetching academic years:', error);
    res.status(500).json({ error: 'Failed to fetch academic years' });
  }
};

// Get current academic year
export const getCurrentAcademicYear = async (req, res) => {
  try {
    const currentYear = await AcademicYear.findOne({ isCurrent: true });
    
    if (!currentYear) {
      return res.status(404).json({ error: 'No current academic year set' });
    }
    
    res.json(currentYear);
  } catch (error) {
    console.error('Error fetching current academic year:', error);
    res.status(500).json({ error: 'Failed to fetch current academic year' });
  }
};

// Create new academic year
export const createAcademicYear = async (req, res) => {
  try {
    const { name, displayName, startDate, endDate, isActive, isCurrent, description } = req.body;
    
    // Validate required fields
    if (!name || !displayName || !startDate || !endDate) {
      return res.status(400).json({ 
        error: 'Name, display name, start date, and end date are required' 
      });
    }
    
    // Check if academic year with same name exists
    const existing = await AcademicYear.findOne({ name });
    if (existing) {
      return res.status(400).json({ 
        error: 'Academic year with this name already exists' 
      });
    }
    
    // Create new academic year
    const academicYear = new AcademicYear({
      name,
      displayName,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      isActive: isActive || false,
      isCurrent: isCurrent || false,
      description
    });
    
    await academicYear.save();
    
    res.status(201).json({
      message: 'Academic year created successfully',
      academicYear
    });
  } catch (error) {
    console.error('Error creating academic year:', error);
    res.status(500).json({ error: 'Failed to create academic year' });
  }
};

// Update academic year
export const updateAcademicYear = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // If setting as active or current, handle the exclusivity
    const academicYear = await AcademicYear.findByIdAndUpdate(
      id, 
      updates, 
      { new: true, runValidators: true }
    );
    
    if (!academicYear) {
      return res.status(404).json({ error: 'Academic year not found' });
    }
    
    res.json({
      message: 'Academic year updated successfully',
      academicYear
    });
  } catch (error) {
    console.error('Error updating academic year:', error);
    res.status(500).json({ error: 'Failed to update academic year' });
  }
};

// Set current academic year
export const setCurrentAcademicYear = async (req, res) => {
  try {
    const { id } = req.params;
    
    // First, remove current flag from all other years
    await AcademicYear.updateMany({}, { isCurrent: false });
    
    // Set the specified year as current
    const academicYear = await AcademicYear.findByIdAndUpdate(
      id,
      { isCurrent: true },
      { new: true }
    );
    
    if (!academicYear) {
      return res.status(404).json({ error: 'Academic year not found' });
    }
    
    res.json({
      message: 'Current academic year updated successfully',
      academicYear
    });
  } catch (error) {
    console.error('Error setting current academic year:', error);
    res.status(500).json({ error: 'Failed to set current academic year' });
  }
};

// Delete academic year
export const deleteAcademicYear = async (req, res) => {
  try {
    const { id } = req.params;
    
    const academicYear = await AcademicYear.findById(id);
    if (!academicYear) {
      return res.status(404).json({ error: 'Academic year not found' });
    }
    
    // Check if this academic year has any associated students
    // (You might want to add this check)
    
    await AcademicYear.findByIdAndDelete(id);
    
    res.json({
      message: 'Academic year deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting academic year:', error);
    res.status(500).json({ error: 'Failed to delete academic year' });
  }
};