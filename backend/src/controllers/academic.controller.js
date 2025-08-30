import Standard from '../models/Standard.js';
import Section from '../models/Section.js';
import Student from '../models/Student.js';

export const createStandard = async (req, res) => {
  const std = await Standard.create({ name: req.body.name });
  res.json(std);
};
export const listStandards = async (req, res) => {
  const list = await Standard.find().sort({ name: 1 });
  res.json(list);
};
export const updateStandard = async (req, res) => {
  const { id } = req.params;
  const up = await Standard.findByIdAndUpdate(id, { name: req.body.name }, { new: true });
  if (!up) return res.status(404).json({ message: 'Standard not found' });
  res.json(up);
};
export const deleteStandard = async (req, res) => {
  const { id } = req.params;
  const del = await Standard.findByIdAndDelete(id);
  if (!del) return res.status(404).json({ message: 'Standard not found' });
  res.json({ message: 'Deleted' });
};
export const createSection = async (req, res) => {
  const sec = await Section.create({ name: req.body.name, standard: req.body.standard });
  res.json(sec);
};
export const listSections = async (req, res) => {
  const standard = req.query.standard;
  const q = standard ? { standard } : {};
  const list = await Section.find(q).populate('standard', 'name').sort({ name: 1 });
  res.json(list);
};
export const updateSection = async (req, res) => {
  const { id } = req.params;
  const up = await Section.findByIdAndUpdate(id, { name: req.body.name, standard: req.body.standard }, { new: true });
  if (!up) return res.status(404).json({ message: 'Section not found' });
  res.json(up);
};
export const deleteSection = async (req, res) => {
  const { id } = req.params;
  const del = await Section.findByIdAndDelete(id);
  if (!del) return res.status(404).json({ message: 'Section not found' });
  res.json({ message: 'Deleted' });
};

// Get available classes with their sections and student counts
export const getAvailableClasses = async (req, res) => {
  try {
    // Get all standards
    const standards = await Standard.find().sort({ name: 1 });
    
    // Get all sections with their standard info
    const sections = await Section.find().populate('standard', 'name');
    
    // Get student counts per section
    const studentCounts = await Student.aggregate([
      { 
        $match: { 
          active: true,
          section: { $ne: null } // Only count students who have been assigned to sections
        } 
      },
      {
        $group: {
          _id: '$section',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Create a map for quick lookup of student counts
    const countMap = {};
    studentCounts.forEach(item => {
      countMap[item._id.toString()] = item.count;
    });
    
    // Build the result structure
    const result = [];
    
    for (const standard of standards) {
      // Get sections for this standard
      const standardSections = sections.filter(section => 
        section.standard && section.standard._id.toString() === standard._id.toString()
      );
      
      // Only include standards that have sections with students
      if (standardSections.length > 0) {
        const sectionsWithCounts = standardSections.map(section => ({
          _id: section._id,
          name: section.name,
          studentCount: countMap[section._id.toString()] || 0
        }));
        
        // Only include sections that have students
        const activeSections = sectionsWithCounts.filter(section => section.studentCount > 0);
        
        if (activeSections.length > 0) {
          const totalStudents = activeSections.reduce((sum, section) => sum + section.studentCount, 0);
          
          result.push({
            _id: standard._id,
            name: standard.name,
            sections: activeSections,
            totalStudents
          });
        }
      }
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching available classes:', error);
    res.status(500).json({ message: 'Failed to fetch available classes', error: error.message });
  }
};
