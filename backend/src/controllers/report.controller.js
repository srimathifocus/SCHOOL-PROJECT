import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import FeeStructure from '../models/FeeStructure.js';
import { exportFees } from '../utils/excel.js';

export const collectionByDate = async (req, res) => {
  const { from, to } = req.query;
  const f = new Date(from);
  const t = new Date(to);
  const list = await Payment.find({ date: { $gte: f, $lte: t } }).populate('student','admissionNo name');
  res.json(list);
};

export const outstanding = async (req, res) => {
  const students = await Student.find({ active: true });
  const rows = [];
  for (const s of students) {
    const fsDoc = await FeeStructure.findOne({ standard: s.standard });
    const fees = fsDoc?.fees || [];
    // Resolve applicable components
    const studentMap = Object.fromEntries((s.feeComponents || []).map(fc => [fc.key, fc]));
    const applicable = fees.filter(f => !f.optional || (studentMap[f.key]?.enabled === true));
    const totals = Object.fromEntries(applicable.map(f => [f.key || (f.name||'').toLowerCase(), (studentMap[f.key]?.customAmount ?? f.amount) ]));

    const agg = await Payment.aggregate([
      { $match: { student: s._id } },
      { $unwind: { path: "$allocations", preserveNullAndEmptyArrays: true } },
      { $group: { _id: "$allocations.key", paid: { $sum: "$allocations.amount" }, sumAmount: { $sum: "$amount" } } }
    ]);
    const paidByKey = Object.fromEntries(agg.filter(a=>a._id).map(a => [a._id, a.paid]));

    const components = Object.keys(totals).map(key => ({
      key,
      total: totals[key] || 0,
      paid: paidByKey[key] || 0,
      balance: Math.max((totals[key] || 0) - (paidByKey[key] || 0), 0)
    }));

    const paidTotal = components.reduce((a,c)=>a+c.paid,0);
    const balanceTotal = components.reduce((a,c)=>a+c.balance,0);
    if (balanceTotal > 0) {
      rows.push({ standard: s.standard?.toString(), section: s.section?.toString(), admissionNo: s.admissionNo, name: s.name, paid: paidTotal, balance: balanceTotal, status: 'Pending', components });
    }
  }
  res.json(rows);
};

export const exportOutstanding = async (req, res) => {
  const rows = await outstandingToRows();
  const file = await exportFees(rows, process.env.DOWNLOAD_DIR || './downloads');
  res.json({ file });
};

const outstandingToRows = async () => {
  const students = await Student.find({ active: true }).populate('standard','name').populate('section','name');
  const rows = [];
  for (const s of students) {
    const fsDoc = await FeeStructure.findOne({ standard: s.standard });
    const totalFee = fsDoc?.totalFee || 0;
    const agg = await Payment.aggregate([{ $match: { student: s._id } }, { $group: { _id: '$student', paid: { $sum: '$amount' } } }]);
    const paid = agg.length ? agg[0].paid : 0;
    if (paid < totalFee) {
      rows.push({ standard: s.standard?.name, section: s.section?.name, admissionNo: s.admissionNo, name: s.name, paid, balance: totalFee - paid, status: 'Pending' });
    }
  }
  return rows;
};
