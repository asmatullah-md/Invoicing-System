import express from 'express';
import { recordPayment } from '../controllers/paymentController.js';

const router = express.Router();
router.post('/',recordPayment);

export default router;