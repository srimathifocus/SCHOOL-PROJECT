import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export const generateTC = (student, tcNo, outputDir) => {
  const doc = new PDFDocument();
  const file = path.join(outputDir, `TC_${student.admissionNo}_${tcNo}.pdf`);
  const stream = fs.createWriteStream(file);
  doc.pipe(stream);
  doc.fontSize(18).text('Transfer Certificate', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`TC No: ${tcNo}`);
  doc.text(`Student: ${student.name} (${student.gender})`);
  doc.text(`Admission No: ${student.admissionNo}`);
  doc.text(`Standard/Section: ${student.standard?.name || ''}/${student.section?.name || ''}`);
  doc.text(`Date: ${new Date().toLocaleDateString()}`);
  doc.end();
  return new Promise((resolve) => stream.on('finish', () => resolve(file)));
};

export const generateReceipt = (student, payment, outputDir) => {
  const doc = new PDFDocument();
  const file = path.join(outputDir, `RCPT_${payment.receiptNo}.pdf`);
  const stream = fs.createWriteStream(file);
  doc.pipe(stream);
  doc.fontSize(18).text('Fee Receipt', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Receipt No: ${payment.receiptNo}`);
  doc.text(`Date: ${new Date(payment.date).toLocaleDateString()}`);
  doc.text(`Student: ${student.name} (Adm No: ${student.admissionNo})`);
  doc.text(`Term: ${payment.termNo}`);
  doc.text(`Amount: ₹${payment.amount}`);
  doc.end();
  return new Promise((resolve) => stream.on('finish', () => resolve(file)));
};
