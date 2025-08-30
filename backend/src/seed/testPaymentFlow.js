import dotenv from 'dotenv';
import '../config/db.js';
import Student from '../models/Student.js';
import Payment from '../models/Payment.js';

dotenv.config();

const testPaymentFlow = async () => {
  try {
    console.log('💳 Testing payment flow...');

    // Find our test student
    const student = await Student.findOne({ admissionNo: '2024001' });
    if (!student) {
      console.log('❌ Test student not found');
      return;
    }

    console.log(`👤 Student: ${student.name} (${student.admissionNo})`);

    // Make a payment - pay ₹5000 towards tuition
    const paymentData = {
      student: student._id,
      termNo: 1,
      receiptNo: `RCP${Date.now()}001`,
      amount: 5000,
      allocations: [
        { key: 'tuition', amount: 5000 }
      ],
      remarks: 'First payment - Tuition fee'
    };

    const payment = await Payment.create(paymentData);
    console.log(`✅ Payment recorded: ₹${payment.amount} (${payment.remarks})`);

    // Make another payment - pay ₹3000 towards books  
    const payment2Data = {
      student: student._id,
      termNo: 2, 
      receiptNo: `RCP${Date.now()}002`,
      amount: 3000,
      allocations: [
        { key: 'books', amount: 3000 }
      ],
      remarks: 'Second payment - Books fee'
    };

    const payment2 = await Payment.create(payment2Data);
    console.log(`✅ Payment recorded: ₹${payment2.amount} (${payment2.remarks})`);

    // Check payment history
    const payments = await Payment.find({ student: student._id }).sort({ createdAt: -1 });
    console.log('\n📋 Payment History:');
    payments.forEach((p, i) => {
      console.log(`${i + 1}. ₹${p.amount} - ${p.remarks} (${p.paymentMethod})`);
      p.allocations.forEach(alloc => {
        console.log(`   └── ${alloc.key}: ₹${alloc.amount}`);
      });
    });

    console.log('\n🎉 Payment flow test completed successfully!');
    
  } catch (error) {
    console.error('❌ Error testing payment flow:', error.message);
  } finally {
    process.exit(0);
  }
};

testPaymentFlow();