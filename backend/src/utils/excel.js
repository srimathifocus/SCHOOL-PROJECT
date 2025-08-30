import ExcelJS from 'exceljs';
import path from 'path';
import fs from 'fs';

export const exportStudents = async (students, outputDir) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Students');
  ws.addRow(['Admission No','Roll No','Name','Father Name','Address','Gender','Standard','Section','Active']);
  students.forEach(s => {
    ws.addRow([s.admissionNo, s.rollNo, s.name, s.fatherName, s.address, s.gender, s.standard?.name, s.section?.name, s.active]);
  });
  const file = path.join(outputDir, `students_export_${Date.now()}.xlsx`);
  await wb.xlsx.writeFile(file);
  return file;
};

export const exportFees = async (rows, outputDir) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Fees');
  ws.addRow(['Standard','Section','Admission No','Student Name','Paid','Balance','Status']);
  rows.forEach(r => ws.addRow([r.standard, r.section, r.admissionNo, r.name, r.paid, r.balance, r.status]));
  const file = path.join(outputDir, `fees_report_${Date.now()}.xlsx`);
  await wb.xlsx.writeFile(file);
  return file;
};
