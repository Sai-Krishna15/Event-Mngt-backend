import crypto from 'crypto';
import { getRazorpayInstance, razorpayConfig } from '../config/razorpay.config';

export interface CreateOrderOptions {
    amount: number;
    currency?: string;
    receipt: string;
    notes?: Record<string, any>;
}

export interface VerifyPaymentOptions {
    orderId: string;
    paymentId: string;
    signature: string;
}

export interface RefundOptions {
    paymentId: string;
    amount?: number;
    notes?: Record<string, any>;
}

class RazorpayService {
    /**
     * Create a Razorpay order
     */
    async createOrder(options: CreateOrderOptions) {
        try {
            const razorpay = getRazorpayInstance();

            const orderOptions = {
                amount: Math.round(options.amount * 100), // Convert to paise
                currency: options.currency || razorpayConfig.currency,
                receipt: options.receipt,
                notes: options.notes || {},
            };

            const order = await razorpay.orders.create(orderOptions);

            return {
                success: true,
                order: {
                    id: order.id,
                    amount: Number(order.amount) / 100, // Convert back to rupees
                    currency: order.currency,
                    receipt: order.receipt,
                    status: order.status,
                },
            };
        } catch (error: any) {
            console.error('Razorpay order creation error:', error);
            return {
                success: false,
                error: error.message || 'Failed to create order',
            };
        }
    }

    /**
     * Verify payment signature
     */
    verifyPaymentSignature(options: VerifyPaymentOptions): boolean {
        try {
            const { orderId, paymentId, signature } = options;

            // Create signature string
            const text = `${orderId}|${paymentId}`;

            // Generate expected signature
            const expectedSignature = crypto
                .createHmac('sha256', razorpayConfig.keySecret)
                .update(text)
                .digest('hex');

            // Compare signatures
            return expectedSignature === signature;
        } catch (error: any) {
            console.error('Signature verification error:', error);
            return false;
        }
    }

    /**
     * Fetch payment details
     */
    async fetchPayment(paymentId: string) {
        try {
            const razorpay = getRazorpayInstance();
            const payment = await razorpay.payments.fetch(paymentId);

            return {
                success: true,
                payment: {
                    id: payment.id,
                    amount: Number(payment.amount) / 100,
                    currency: payment.currency,
                    status: payment.status,
                    method: payment.method,
                    email: payment.email,
                    contact: payment.contact,
                    createdAt: payment.created_at,
                },
            };
        } catch (error: any) {
            console.error('Fetch payment error:', error);
            return {
                success: false,
                error: error.message || 'Failed to fetch payment',
            };
        }
    }

    /**
     * Initiate refund
     */
    async initiateRefund(options: RefundOptions) {
        try {
            const razorpay = getRazorpayInstance();

            const refundOptions: any = {
                payment_id: options.paymentId,
                notes: options.notes || {},
            };

            // If amount is specified, do partial refund
            if (options.amount) {
                refundOptions.amount = Math.round(options.amount * 100);
            }

            const refund = await razorpay.payments.refund(options.paymentId, refundOptions);

            return {
                success: true,
                refund: {
                    id: refund.id,
                    paymentId: refund.payment_id,
                    amount: Number(refund.amount) / 100,
                    currency: refund.currency,
                    status: refund.status,
                    createdAt: refund.created_at,
                },
            };
        } catch (error: any) {
            console.error('Refund initiation error:', error);
            return {
                success: false,
                error: error.message || 'Failed to initiate refund',
            };
        }
    }

    /**
     * Fetch refund details
     */
    async fetchRefund(refundId: string) {
        try {
            const razorpay = getRazorpayInstance();
            const refund = await razorpay.refunds.fetch(refundId);

            return {
                success: true,
                refund: {
                    id: refund.id,
                    paymentId: refund.payment_id,
                    amount: Number(refund.amount) / 100,
                    currency: refund.currency,
                    status: refund.status,
                    createdAt: refund.created_at,
                },
            };
        } catch (error: any) {
            console.error('Fetch refund error:', error);
            return {
                success: false,
                error: error.message || 'Failed to fetch refund',
            };
        }
    }

    /**
     * Verify webhook signature
     */
    verifyWebhookSignature(body: string, signature: string): boolean {
        try {
            if (!razorpayConfig.webhookSecret) {
                console.error('Webhook secret not configured');
                return false;
            }

            const expectedSignature = crypto
                .createHmac('sha256', razorpayConfig.webhookSecret)
                .update(body)
                .digest('hex');

            return expectedSignature === signature;
        } catch (error: any) {
            console.error('Webhook signature verification error:', error);
            return false;
        }
    }

    /**
     * Generate payment link (for future use)
     */
    async createPaymentLink(options: {
        amount: number;
        currency?: string;
        description: string;
        customer: {
            name: string;
            email?: string;
            contact: string;
        };
        notify?: {
            sms?: boolean;
            email?: boolean;
        };
        callback_url?: string;
        callback_method?: string;
    }) {
        try {
            const razorpay = getRazorpayInstance();

            const linkOptions = {
                amount: Math.round(options.amount * 100),
                currency: options.currency || razorpayConfig.currency,
                description: options.description,
                customer: options.customer,
                notify: options.notify || { sms: true, email: true },
                callback_url: options.callback_url,
                callback_method: options.callback_method || 'get',
            };

            const paymentLink = await razorpay.paymentLink.create(linkOptions);

            return {
                success: true,
                paymentLink: {
                    id: paymentLink.id,
                    shortUrl: paymentLink.short_url,
                    amount: Number(paymentLink.amount) / 100,
                    status: paymentLink.status,
                },
            };
        } catch (error: any) {
            console.error('Payment link creation error:', error);
            return {
                success: false,
                error: error.message || 'Failed to create payment link',
            };
        }
    }
}

export const razorpayService = new RazorpayService();
