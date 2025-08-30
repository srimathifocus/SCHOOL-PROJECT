import Staff from '../models/Staff.js';
import Standard from '../models/Standard.js';

export const createStaff = async (req, res) => {
  const { name, qualification, contactNo, salaryInfo, dateOfJoining, standards } = req.body;
  
  // Validate mandatory field
  if (!name) {
    return res.status(400).json({ message: 'Name is required' });
  }
  
  const staffData = { 
    name, 
    qualification, 
    contactNo,
    salaryInfo: salaryInfo || { basic: 0, allowances: 0, total: 0 },
    dateOfJoining: dateOfJoining && dateOfJoining.trim() ? new Date(dateOfJoining) : undefined,
    standards: standards || [] 
  };
  const staff = await Staff.create(staffData);
  
  // Populate for immediate UI display
  await staff.populate('standards', 'name');
  res.json(staff);
};
export const updateStaff = async (req, res) => {
  const updateData = { ...req.body };
  
  // Handle dateOfJoining properly
  if (updateData.dateOfJoining !== undefined) {
    updateData.dateOfJoining = updateData.dateOfJoining && updateData.dateOfJoining.trim() 
      ? new Date(updateData.dateOfJoining) 
      : undefined;
  }
  
  const updatedStaff = await Staff.findByIdAndUpdate(req.params.id, updateData, { new: true })
    .populate('standards', 'name');
  res.json(updatedStaff);
};
export const deleteStaff = async (req, res) => {
  await Staff.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
};
export const listStaff = async (req, res) => {
  const list = await Staff.find().populate('standards', 'name');
  res.json(list);
};
export const assignStandards = async (req, res) => {
  const { standardIds } = req.body;
  const exists = await Standard.find({ _id: { $in: standardIds } }, '_id');
  const s = await Staff.findByIdAndUpdate(req.params.id, { standards: exists.map(e => e._id) }, { new: true });
  res.json(s);
};
