import express from 'express';
import {
  getBusPayments,
  getBusPaymentSummary,
  generateMonthlyBusPayments,
  collectBusPayment,
  getPendingPaymentsByRoute
} from '../controllers/busPaymentController.js';

const router = express.Router();

// GET /api/bus-payments - Get bus payments with filters
router.get('/', getBusPayments);

// GET /api/bus-payments/summary - Get bus payment summary
router.get('/summary', getBusPaymentSummary);

// GET /api/bus-payments/route/:routeId/pending - Get pending payments for a route
router.get('/route/:routeId/pending', getPendingPaymentsByRoute);

// POST /api/bus-payments/generate - Generate monthly bus payments
router.post('/generate', generateMonthlyBusPayments);

// PUT /api/bus-payments/:id/collect - Collect bus fee payment
router.put('/:id/collect', collectBusPayment);

export default router;