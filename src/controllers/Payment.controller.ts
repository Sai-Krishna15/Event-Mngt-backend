import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { razorpayService } from '../services/razorpay.service';
import { Payment, PaymentStatus, PaymentType } from '../models/Payment.model';
import { Booking } from '../models/Booking.model';
import { Subscription, SUBSCRIPTION_PLANS } from '../models/Subscription.model';
import { calculateRefund } from '../utils/refund.policy';
import mongoose from 'mongoose';

/**
 * Create Razorpay order for booking payment
 */
export const createBookingOrder = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { bookingId } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        if (!bookingId) {
            return res.status(400).json({
                success: false,
                message: 'Booking ID is required',
            });
        }

        // Fetch booking
        const booking = await Booking.findById(bookingId).populate('items.serviceId');

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found',
            });
        }

        // Verify booking belongs to user
        if (booking.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized access to booking',
            });
        }

        // Calculate total amount
        let totalAmount = 0;
        booking.items.forEach((item: any) => {
            totalAmount += item.price * item.quantity;
        });

        // Create Razorpay order
        const orderResult = await razorpayService.createOrder({
            amount: totalAmount,
            receipt: `booking_${bookingId}`,
            notes: {
                bookingId: bookingId.toString(),
                userId: userId.toString(),
                type: 'booking_payment',
            },
        });

        if (!orderResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to create payment order',
                error: orderResult.error,
            });
        }

        // Create payment record
        const payment = await Payment.create({
            bookingId,
            userId,
            amount: totalAmount,
            currency: 'INR',
            type: PaymentType.ADVANCE,
            status: PaymentStatus.PENDING,
            gateway: 'razorpay',
            gatewayOrderId: orderResult.order?.id,
            metadata: {
                bookingDetails: {
                    serviceCount: booking.items.length,
                    eventDate: booking.eventDate,
                },
            },
        });

        res.status(200).json({
            success: true,
            message: 'Payment order created successfully',
            data: {
                orderId: orderResult.order?.id,
                amount: totalAmount,
                currency: 'INR',
                paymentId: payment._id,
                keyId: process.env.RAZORPAY_KEY_ID,
            },
        });
    } catch (error: any) {
        console.error('Create booking order error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create booking order',
            error: error.message,
        });
    }
};

/**
 * Create Razorpay order for subscription payment
 */
export const createSubscriptionOrder = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const userId = req.user?._id;
        const { tier } = req.body;

        if (!vendorId || !userId) {
            return res.status(401).json({
                success: false,
                message: 'Vendor not authenticated',
            });
        }

        if (!tier) {
            return res.status(400).json({
                success: false,
                message: 'Subscription tier is required',
            });
        }

        // Get subscription plan details
        const plan = SUBSCRIPTION_PLANS[tier as keyof typeof SUBSCRIPTION_PLANS];

        if (!plan) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription tier',
            });
        }

        // Create Razorpay order
        const orderResult = await razorpayService.createOrder({
            amount: plan.price,
            receipt: `subscription_${vendorId}_${Date.now()}`,
            notes: {
                vendorId: vendorId.toString(),
                userId: userId.toString(),
                tier,
                type: 'subscription_payment',
            },
        });

        if (!orderResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to create payment order',
                error: orderResult.error,
            });
        }

        // Create payment record
        const payment = await Payment.create({
            userId,
            vendorId,
            amount: plan.price,
            currency: 'INR',
            type: PaymentType.ADVANCE,
            status: PaymentStatus.PENDING,
            gateway: 'razorpay',
            gatewayOrderId: orderResult.order?.id,
            metadata: {
                subscriptionDetails: {
                    tier,
                    planName: plan.name,
                    duration: plan.duration,
                },
            },
        });

        res.status(200).json({
            success: true,
            message: 'Payment order created successfully',
            data: {
                orderId: orderResult.order?.id,
                amount: plan.price,
                currency: 'INR',
                paymentId: payment._id,
                keyId: process.env.RAZORPAY_KEY_ID,
                planDetails: {
                    name: plan.name,
                    price: plan.price,
                    duration: plan.duration,
                },
            },
        });
    } catch (error: any) {
        console.error('Create subscription order error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create subscription order',
            error: error.message,
        });
    }
};

/**
 * Verify payment after completion
 */
export const verifyPayment = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { orderId, paymentId, signature } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        if (!orderId || !paymentId || !signature) {
            return res.status(400).json({
                success: false,
                message: 'Order ID, Payment ID, and Signature are required',
            });
        }

        // Verify signature
        const isValid = razorpayService.verifyPaymentSignature({
            orderId,
            paymentId,
            signature,
        });

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment signature',
            });
        }

        // Find payment record
        const payment = await Payment.findOne({ gatewayOrderId: orderId });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment record not found',
            });
        }

        // Fetch payment details from Razorpay
        const paymentDetails = await razorpayService.fetchPayment(paymentId);

        // Update payment record
        payment.status = PaymentStatus.SUCCESS;
        payment.gatewayPaymentId = paymentId;
        payment.gatewaySignature = signature;
        payment.method = paymentDetails.payment?.method;
        payment.razorpayResponse = paymentDetails.payment;
        payment.completedAt = new Date();
        await payment.save();

        // Update booking or subscription based on payment type
        if (payment.bookingId) {
            await Booking.findByIdAndUpdate(payment.bookingId, {
                paymentStatus: 'paid',
                status: 'confirmed',
            });
        }

        if (payment.subscriptionId) {
            await Subscription.findByIdAndUpdate(payment.subscriptionId, {
                status: 'active',
                $push: {
                    paymentHistory: {
                        amount: payment.amount,
                        paymentDate: new Date(),
                        paymentMethod: payment.method || 'razorpay',
                        transactionId: paymentId,
                        status: 'success',
                    },
                },
            });
        }

        res.status(200).json({
            success: true,
            message: 'Payment verified successfully',
            data: {
                paymentId: payment._id,
                status: payment.status,
                amount: payment.amount,
                method: payment.method,
            },
        });
    } catch (error: any) {
        console.error('Verify payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify payment',
            error: error.message,
        });
    }
};

/**
 * Initiate refund for booking
 */
export const initiateRefund = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { paymentId } = req.params;
        const { reason } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        // Find payment
        const payment = await Payment.findById(paymentId).populate('bookingId');

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found',
            });
        }

        // Verify payment belongs to user
        if (payment.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized access to payment',
            });
        }

        // Check if payment is successful
        if (payment.status !== PaymentStatus.SUCCESS) {
            return res.status(400).json({
                success: false,
                message: 'Only successful payments can be refunded',
            });
        }

        // Check if already refunded
        if (payment.refundId || payment.refundAmount) {
            return res.status(400).json({
                success: false,
                message: 'Payment already refunded',
            });
        }

        // Get booking details for refund calculation
        const booking: any = payment.bookingId;
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Associated booking not found',
            });
        }

        // Calculate refund amount based on policy
        const refundPolicy = calculateRefund(booking.eventDate, payment.amount);

        if (!refundPolicy.isEligible) {
            return res.status(400).json({
                success: false,
                message: refundPolicy.reason,
            });
        }

        // Initiate refund with Razorpay
        const refundResult = await razorpayService.initiateRefund({
            paymentId: payment.gatewayPaymentId!,
            amount: refundPolicy.refundAmount,
            notes: {
                reason: reason || 'Customer requested cancellation',
                refundPercentage: refundPolicy.refundPercentage,
            },
        });

        if (!refundResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to initiate refund',
                error: refundResult.error,
            });
        }

        // Update payment record
        payment.status = PaymentStatus.REFUNDED;
        payment.refundId = refundResult.refund?.id;
        payment.refundAmount = refundPolicy.refundAmount;
        payment.refundStatus = 'pending';
        await payment.save();

        // Update booking status
        await Booking.findByIdAndUpdate(booking._id, {
            status: 'cancelled',
            paymentStatus: 'refunded',
        });

        res.status(200).json({
            success: true,
            message: 'Refund initiated successfully',
            data: {
                refundId: refundResult.refund?.id,
                refundAmount: refundPolicy.refundAmount,
                refundPercentage: refundPolicy.refundPercentage,
                reason: refundPolicy.reason,
                status: 'pending',
            },
        });
    } catch (error: any) {
        console.error('Initiate refund error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to initiate refund',
            error: error.message,
        });
    }
};

/**
 * Get payment status
 */
export const getPaymentStatus = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { orderId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        const payment = await Payment.findOne({ gatewayOrderId: orderId });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found',
            });
        }

        res.status(200).json({
            success: true,
            data: {
                paymentId: payment._id,
                orderId: payment.gatewayOrderId,
                amount: payment.amount,
                currency: payment.currency,
                status: payment.status,
                method: payment.method,
                createdAt: payment.createdAt,
                completedAt: payment.completedAt,
            },
        });
    } catch (error: any) {
        console.error('Get payment status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment status',
            error: error.message,
        });
    }
};

/**
 * Get transaction history
 */
export const getTransactionHistory = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { page = 1, limit = 10, status } = req.query;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        const query: any = { userId };

        if (status) {
            query.status = status;
        }

        const payments = await Payment.find(query)
            .sort({ createdAt: -1 })
            .limit(Number(limit))
            .skip((Number(page) - 1) * Number(limit))
            .populate('bookingId', 'eventDate status')
            .populate('subscriptionId', 'tier status');

        const total = await Payment.countDocuments(query);

        res.status(200).json({
            success: true,
            data: {
                payments,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
                    total,
                    pages: Math.ceil(total / Number(limit)),
                },
            },
        });
    } catch (error: any) {
        console.error('Get transaction history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get transaction history',
            error: error.message,
        });
    }
};

/**
 * Handle Razorpay webhook
 */
export const handleWebhook = async (req: AuthRequest, res: Response) => {
    try {
        const signature = req.headers['x-razorpay-signature'] as string;
        const body = JSON.stringify(req.body);

        // Verify webhook signature
        const isValid = razorpayService.verifyWebhookSignature(body, signature);

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: 'Invalid webhook signature',
            });
        }

        const event = req.body;

        // Handle different webhook events
        switch (event.event) {
            case 'payment.captured':
                await handlePaymentCaptured(event.payload.payment.entity);
                break;

            case 'payment.failed':
                await handlePaymentFailed(event.payload.payment.entity);
                break;

            case 'refund.processed':
                await handleRefundProcessed(event.payload.refund.entity);
                break;

            default:
                console.log('Unhandled webhook event:', event.event);
        }

        res.status(200).json({ success: true });
    } catch (error: any) {
        console.error('Webhook handler error:', error);
        res.status(500).json({
            success: false,
            message: 'Webhook processing failed',
            error: error.message,
        });
    }
};

// Helper functions for webhook event handling

async function handlePaymentCaptured(paymentEntity: any) {
    const payment = await Payment.findOne({ gatewayPaymentId: paymentEntity.id });

    if (payment && payment.status !== PaymentStatus.SUCCESS) {
        payment.status = PaymentStatus.SUCCESS;
        payment.completedAt = new Date();
        payment.razorpayResponse = paymentEntity;
        await payment.save();

        // Update associated booking or subscription
        if (payment.bookingId) {
            await Booking.findByIdAndUpdate(payment.bookingId, {
                paymentStatus: 'paid',
                status: 'confirmed',
            });
        }
    }
}

async function handlePaymentFailed(paymentEntity: any) {
    const payment = await Payment.findOne({ gatewayOrderId: paymentEntity.order_id });

    if (payment) {
        payment.status = PaymentStatus.FAILED;
        payment.failureReason = paymentEntity.error_description || 'Payment failed';
        payment.razorpayResponse = paymentEntity;
        await payment.save();
    }
}

async function handleRefundProcessed(refundEntity: any) {
    const payment = await Payment.findOne({ refundId: refundEntity.id });

    if (payment) {
        payment.refundStatus = 'processed';
        await payment.save();
    }
}
