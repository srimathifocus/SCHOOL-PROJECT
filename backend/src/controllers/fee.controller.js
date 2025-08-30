import FeeStructure from '../models/FeeStructure.js';
import Student from '../models/Student.js';
import Payment from '../models/Payment.js';
import { generateReceipt } from '../utils/pdf.js';
import path from 'path';
import fs from 'fs';

/** Set fee structure for a standard */
export const setFee = async (req, res) => {
  const { standard, fees } = req.body;
  const totalFee = fees.reduce((acc, fee) => acc + fee.amount, 0);
  const up = await FeeStructure.findOneAndUpdate({ standard }, { fees, totalFee }, { upsert: true, new: true });
  
  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    io.emit('feeStructure:updated', up);
  }
  
  res.json(up);
};

/** Get fee structure(s) */
export const getFeeStructures = async (req, res) => {
  const { standard } = req.query;
  const q = standard ? { standard } : {};
  const list = await FeeStructure.find(q);
  if (standard) return res.json(list[0] || null);
  res.json(list);
};

/** Delete fee structure by standard */
export const deleteFeeStructure = async (req, res) => {
  const { standardId } = req.params;
  const del = await FeeStructure.findOneAndDelete({ standard: standardId });
  if (!del) return res.status(404).json({ message: 'Fee structure not found' });
  
  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    io.emit('feeStructure:deleted', { standardId });
  }
  
  res.json({ message: 'Deleted' });
};

/** Collect payment - auto term number with component allocations */
export const collectPayment = async (req, res) => {
  const { studentId, amount, remarks, allocations } = req.body;
  const student = await Student.findById(studentId);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  const fsDoc = await FeeStructure.findOne({ standard: student.standard });
  if (!fsDoc) return res.status(400).json({ message: 'Fee structure missing for student standard' });

  // Resolve applicable components for this student
  const fees = fsDoc.fees || [];
  const studentMap = Object.fromEntries((student.feeComponents || []).map(fc => [fc.key, fc]));
  const applicable = fees.filter(f => !f.optional || (studentMap[f.key]?.enabled === true));
  // Compute per-component totals and paid so far
  const totals = Object.fromEntries(applicable.map(f => [f.key || (f.name||'').toLowerCase(), (studentMap[f.key]?.customAmount ?? f.amount) ]));

  const agg = await Payment.aggregate([
    { $match: { student: student._id } },
    { $unwind: { path: "$allocations", preserveNullAndEmptyArrays: true } },
    { $group: { _id: "$allocations.key", paid: { $sum: "$allocations.amount" }, sumAmount: { $sum: "$amount" } } }
  ]);
  const paidByKey = Object.fromEntries(agg.filter(a=>a._id).map(a => [a._id, a.paid]));
  const totalPaid = agg.reduce((a,b)=> a + (b.sumAmount || 0), 0);
  const overallTotal = Object.values(totals).reduce((a,b)=>a+b,0);
  const overallBalance = overallTotal - totalPaid;

  if (amount > overallBalance) return res.status(400).json({ message: 'Amount exceeds balance' });

  // Validate allocations if provided
  let finalAllocations = Array.isArray(allocations) ? allocations : [];
  const sumAlloc = finalAllocations.reduce((a,b)=>a + (Number(b.amount)||0), 0);
  if (finalAllocations.length && Math.round(sumAlloc*100) !== Math.round(Number(amount)*100)) {
    return res.status(400).json({ message: 'Allocations must sum to amount' });
  }
  // If not provided, auto-allocate in fee order
  if (!finalAllocations.length) {
    let remaining = Number(amount);
    finalAllocations = [];
    for (const f of applicable) {
      const key = f.key || (f.name||'').toLowerCase();
      const totalForKey = totals[key] || 0;
      const paidForKey = paidByKey[key] || 0;
      const balForKey = Math.max(totalForKey - paidForKey, 0);
      if (balForKey <= 0) continue;
      const take = Math.min(remaining, balForKey);
      if (take > 0) {
        finalAllocations.push({ key, amount: take });
        remaining -= take;
      }
      if (remaining <= 0) break;
    }
  }

  // Validate no component overpayment
  for (const a of finalAllocations) {
    const key = a.key;
    if (!(key in totals)) return res.status(400).json({ message: `Invalid allocation key: ${key}` });
    const paidForKey = paidByKey[key] || 0;
    const balForKey = Math.max((totals[key] || 0) - paidForKey, 0);
    if (a.amount > balForKey) return res.status(400).json({ message: `Allocation exceeds balance for ${key}` });
  }

  const termNo = (await Payment.countDocuments({ student: student._id })) + 1;
  const receiptNo = `R${Date.now()}`;
  const payment = await Payment.create({ student: student._id, termNo, amount, receiptNo, remarks, allocations: finalAllocations });
  const downloadsDir = process.env.DOWNLOAD_DIR || path.join(process.cwd(), 'downloads');
  if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir, { recursive: true });
  const filePath = await generateReceipt(student, payment, downloadsDir);
  
  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    io.emit('payment:collected', { payment, studentId: student._id });
  }
  
  res.json({ payment, receiptPdf: filePath });
};

/** Get student ledger with installments + component-wise totals */
export const studentLedger = async (req, res) => {
  const studentId = req.params.id;
  const student = await Student.findById(studentId).populate('standard','name').populate('section','name');
  if (!student) return res.status(404).json({ message: 'Student not found' });
  const fsDoc = await FeeStructure.findOne({ standard: student.standard });

  // Resolve applicable components
  const fees = fsDoc?.fees || [];
  const studentMap = Object.fromEntries((student.feeComponents || []).map(fc => [fc.key, fc]));
  const applicable = fees.filter(f => !f.optional || (studentMap[f.key]?.enabled === true));

  const totals = Object.fromEntries(applicable.map(f => [f.key || (f.name||'').toLowerCase(), (studentMap[f.key]?.customAmount ?? f.amount) ]));

  // Payments with allocations
  const payments = await Payment.find({ student: student._id }).sort({ termNo: 1 });
  // Compute paid by key
  const paidByKey = {};
  for (const p of payments) {
    const allocs = Array.isArray(p.allocations) && p.allocations.length ? p.allocations : [{ key: 'academic', amount: p.amount }];
    for (const a of allocs) {
      if (!a || !a.key) continue;
      paidByKey[a.key] = (paidByKey[a.key] || 0) + (a.amount || 0);
    }
  }

  const components = Object.keys(totals).map(key => ({
    key,
    name: (applicable.find(f => (f.key|| (f.name||'').toLowerCase()) === key)?.name) || key,
    total: totals[key] || 0,
    paid: paidByKey[key] || 0,
    balance: Math.max((totals[key] || 0) - (paidByKey[key] || 0), 0)
  }));

  const totalsOverall = components.reduce((acc, c) => {
    acc.total += c.total; acc.paid += c.paid; acc.balance += c.balance; return acc;
  }, { total: 0, paid: 0, balance: 0 });

  res.json({ student, components, totals: totalsOverall, payments });
};

/** Reports */
export const standardReport = async (req, res) => {
  const { standardId } = req.query;
  const students = await Student.find({ standard: standardId, active: true }).populate('section','name');
  const fsDoc = await FeeStructure.findOne({ standard: standardId });
  const fees = fsDoc?.fees || [];
  const rows = [];
  for (const s of students) {
    // Resolve applicable components for each student
    const studentMap = Object.fromEntries((s.feeComponents || []).map(fc => [fc.key, fc]));
    const applicable = fees.filter(f => !f.optional || (studentMap[f.key]?.enabled === true));
    const totals = Object.fromEntries(applicable.map(f => [f.key || (f.name||'').toLowerCase(), (studentMap[f.key]?.customAmount ?? f.amount) ]));

    // Paid by component
    const agg = await Payment.aggregate([
      { $match: { student: s._id } },
      { $unwind: { path: "$allocations", preserveNullAndEmptyArrays: true } },
      { $group: { _id: "$allocations.key", paid: { $sum: "$allocations.amount" }, sumAmount: { $sum: "$amount" } } }
    ]);
    const paidByKey = Object.fromEntries(agg.filter(a=>a._id).map(a => [a._id, a.paid]));

    const components = Object.keys(totals).map(key => ({
      key,
      name: (applicable.find(f => (f.key|| (f.name||'').toLowerCase()) === key)?.name) || key,
      total: totals[key] || 0,
      paid: paidByKey[key] || 0,
      balance: Math.max((totals[key] || 0) - (paidByKey[key] || 0), 0)
    }));

    const paidTotal = components.reduce((a,c)=>a+c.paid,0);
    const balanceTotal = components.reduce((a,c)=>a+c.balance,0);

    rows.push({
      studentId: s._id,
      admissionNo: s.admissionNo,
      name: s.name,
      section: s.section?.name,
      components,
      paidTotal,
      balanceTotal,
      status: balanceTotal === 0 ? 'Paid' : (paidTotal > 0 ? 'Partial' : 'Pending')
    });
  }

  const summary = {
    totalStudents: students.length,
    paid: rows.filter(r => r.status === 'Paid').length,
    pending: rows.filter(r => r.status !== 'Paid').length
  };
  res.json({ summary, rows });
};

export const sectionReport = async (req, res) => {
  const { sectionId } = req.query;
  const students = await Student.find({ section: sectionId, active: true });
  const rows = [];
  for (const s of students) {
    const fsDoc = await FeeStructure.findOne({ standard: s.standard });
    const totalFee = fsDoc?.totalFee || 0;
    const payments = await Payment.aggregate([ { $match: { student: s._id } }, { $group: { _id: '$student', paid: { $sum: '$amount' } } } ]);
    const paid = payments.length ? payments[0].paid : 0;
    rows.push({
      studentId: s._id,
      admissionNo: s.admissionNo,
      name: s.name,
      paid,
      balance: Math.max(totalFee - paid, 0),
      status: paid >= totalFee ? 'Paid' : 'Pending'
    });
  }
  res.json({ rows });
};
