import Student from '../models/Student.js';
import { exportStudents } from '../utils/excel.js';
import path from 'path';
import fs from 'fs';

export const backupAll = async (req, res) => {
  const students = await Student.find().populate('standard','name').populate('section','name');
  const dir = process.env.DOWNLOAD_DIR || path.join(process.cwd(), 'downloads');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const file = await exportStudents(students, dir);
  res.json({ file });
};

export const restore = async (req, res) => {
  // Placeholder: implement reading Excel to recreate students
  res.json({ message: 'Restore endpoint placeholder - parse Excel and upsert' });
};
