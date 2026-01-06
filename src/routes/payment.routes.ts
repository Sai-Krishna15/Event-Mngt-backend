import express from 'express';
import {
    createBookingOrder,
    createSubscriptionOrder,
    verifyPayment,
    initiateRefund,
    getPaymentStatus,
    getTransactionHistory,
    handleWebhook,
} from '../controllers/Payment.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

// Webhook endpoint (must be before other routes and without authentication)
router.post('/webhook', handleWebhook);

// Protected routes (require authentication)

/**
 * @route   POST /api/payment/order/booking
 * @desc    Create Razorpay order for booking payment
 * @access  Private (Customer)
 */
router.post('/order/booking', authenticate, createBookingOrder);

/**
 * @route   POST /api/payment/order/subscription
 * @desc    Create Razorpay order for subscription payment
 * @access  Private (Vendor)
 */
router.post('/order/subscription', authenticate, createSubscriptionOrder);

/**
 * @route   POST /api/payment/verify
 * @desc    Verify payment after completion
 * @access  Private
 */
router.post('/verify', authenticate, verifyPayment);

/**
 * @route   POST /api/payment/refund/:paymentId
 * @desc    Initiate refund for a payment
 * @access  Private (Customer/Admin)
 */
router.post('/refund/:paymentId', authenticate, initiateRefund);

/**
 * @route   GET /api/payment/status/:orderId
 * @desc    Get payment status by order ID
 * @access  Private
 */
router.get('/status/:orderId', authenticate, getPaymentStatus);

/**
 * @route   GET /api/payment/transactions
 * @desc    Get transaction history for user
 * @access  Private
 */
router.get('/transactions', authenticate, getTransactionHistory);

export default router;
