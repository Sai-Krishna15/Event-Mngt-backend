import nodemailer from 'nodemailer';
import { IBooking } from '../models/Booking.model';
import { IPayment } from '../models/Payment.model';
import { IUser } from '../models/User.model';

/**
 * Email Service using Nodemailer
 * Handles all email communications
 */
class EmailService {
    private transporter: nodemailer.Transporter;

    constructor() {
        // Initialize transporter with environment variables
        this.transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.EMAIL_PORT || '587'),
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD,
            },
        });

        // Verify connection configuration
        // this.transporter.verify((error, success) => {
        //     if (error) {
        //         console.error('❌ Email service error:', error);
        //     } else {
        //         console.log('✅ Email service ready');
        //     }
        // });
    }

    /**
     * Send booking confirmation email to customer
     */
    async sendBookingConfirmation(user: IUser, booking: any): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '🎉 Booking Confirmed - EventHub',
                html: this.getBookingConfirmationTemplate(user, booking),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Booking confirmation email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending booking confirmation email:', error);
            // Don't throw error - email failure shouldn't break the flow
        }
    }

    /**
     * Send payment receipt email
     */
    async sendPaymentReceipt(user: IUser, payment: IPayment, booking: any): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '💳 Payment Receipt - EventHub',
                html: this.getPaymentReceiptTemplate(user, payment, booking),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Payment receipt email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending payment receipt email:', error);
        }
    }

    /**
     * Send booking reminder email (24 hours before event)
     */
    async sendBookingReminder(user: IUser, booking: any): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '⏰ Event Reminder - Tomorrow!',
                html: this.getBookingReminderTemplate(user, booking),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Booking reminder email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending booking reminder email:', error);
        }
    }

    /**
     * Send review request email after booking completion
     */
    async sendReviewRequest(user: IUser, booking: any): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '⭐ How was your experience?',
                html: this.getReviewRequestTemplate(user, booking),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Review request email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending review request email:', error);
        }
    }

    /**
     * Send new booking notification to vendor
     */
    async sendVendorNewBooking(vendorEmail: string, booking: any): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: vendorEmail,
                subject: '🔔 New Booking Received!',
                html: this.getVendorNewBookingTemplate(booking),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Vendor new booking email sent to ${vendorEmail}`);
        } catch (error) {
            console.error('❌ Error sending vendor new booking email:', error);
        }
    }

    /**
     * Send booking cancellation email
     */
    async sendBookingCancellation(user: IUser, booking: any, reason?: string): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '❌ Booking Cancelled',
                html: this.getBookingCancellationTemplate(user, booking, reason),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Booking cancellation email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending booking cancellation email:', error);
        }
    }

    /**
     * Send refund confirmation email
     */
    async sendRefundConfirmation(user: IUser, payment: IPayment, refundAmount: number): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '💰 Refund Processed',
                html: this.getRefundConfirmationTemplate(user, payment, refundAmount),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Refund confirmation email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending refund confirmation email:', error);
        }
    }

    /**
     * Send welcome email to new users
     */
    async sendWelcomeEmail(user: IUser): Promise<void> {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || '"EventHub" <noreply@eventhub.com>',
                to: user.email || user.phone,
                subject: '👋 Welcome to EventHub!',
                html: this.getWelcomeEmailTemplate(user),
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`✅ Welcome email sent to ${user.email || user.phone}`);
        } catch (error) {
            console.error('❌ Error sending welcome email:', error);
        }
    }

    // ==================== EMAIL TEMPLATES ====================

    private getBookingConfirmationTemplate(user: IUser, booking: any): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .booking-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
                    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎉 Booking Confirmed!</h1>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        <p>Great news! Your booking has been confirmed.</p>
                        
                        <div class="booking-details">
                            <h3>Booking Details</h3>
                            <div class="detail-row">
                                <strong>Booking ID:</strong>
                                <span>#${booking._id.toString().slice(-8).toUpperCase()}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Event Date:</strong>
                                <span>${new Date(booking.eventDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Total Amount:</strong>
                                <span>₹${booking.totalAmount.toLocaleString('en-IN')}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Status:</strong>
                                <span style="color: #10b981; font-weight: bold;">${booking.status.toUpperCase()}</span>
                            </div>
                        </div>
                        
                        <p>We'll send you a reminder 24 hours before your event.</p>
                        
                        <center>
                            <a href="${process.env.FRONTEND_URL || 'https://eventhub.com'}/bookings/${booking._id}" class="button">View Booking Details</a>
                        </center>
                        
                        <div class="footer">
                            <p>Thank you for choosing EventHub!</p>
                            <p>If you have any questions, reply to this email or contact our support team.</p>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getPaymentReceiptTemplate(user: IUser, payment: IPayment, booking: any): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #10b981; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .receipt { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
                    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                    .total { font-size: 20px; font-weight: bold; color: #10b981; }
                    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>💳 Payment Receipt</h1>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        <p>Your payment has been successfully processed.</p>
                        
                        <div class="receipt">
                            <h3>Payment Details</h3>
                            <div class="detail-row">
                                <strong>Transaction ID:</strong>
                                <span>${payment.gatewayPaymentId || payment._id}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Date:</strong>
                                <span>${new Date(payment.createdAt).toLocaleString('en-IN')}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Payment Method:</strong>
                                <span>${payment.method?.toUpperCase() || 'N/A'}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Status:</strong>
                                <span style="color: #10b981;">${payment.status.toUpperCase()}</span>
                            </div>
                            <div class="detail-row total">
                                <strong>Amount Paid:</strong>
                                <span>₹${payment.amount.toLocaleString('en-IN')}</span>
                            </div>
                        </div>
                        
                        <p>This receipt serves as confirmation of your payment.</p>
                        
                        <div class="footer">
                            <p>Keep this receipt for your records.</p>
                            <p>EventHub - Making events memorable</p>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getBookingReminderTemplate(user: IUser, booking: any): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #f59e0b; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .reminder-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 5px; }
                    .button { display: inline-block; padding: 12px 30px; background: #f59e0b; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>⏰ Event Reminder</h1>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        
                        <div class="reminder-box">
                            <h2>Your event is tomorrow!</h2>
                            <p><strong>Date:</strong> ${new Date(booking.eventDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                            <p><strong>Booking ID:</strong> #${booking._id.toString().slice(-8).toUpperCase()}</p>
                        </div>
                        
                        <p>We hope you're excited! Everything is set for your event.</p>
                        
                        <center>
                            <a href="${process.env.FRONTEND_URL || 'https://eventhub.com'}/bookings/${booking._id}" class="button">View Details</a>
                        </center>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getReviewRequestTemplate(user: IUser, booking: any): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #8b5cf6; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .stars { font-size: 30px; text-align: center; margin: 20px 0; }
                    .button { display: inline-block; padding: 12px 30px; background: #8b5cf6; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>⭐ How was your experience?</h1>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        <p>We hope your event was amazing! We'd love to hear about your experience.</p>
                        
                        <div class="stars">⭐⭐⭐⭐⭐</div>
                        
                        <p>Your feedback helps other customers make informed decisions and helps vendors improve their services.</p>
                        
                        <center>
                            <a href="${process.env.FRONTEND_URL || 'https://eventhub.com'}/bookings/${booking._id}/review" class="button">Write a Review</a>
                        </center>
                        
                        <p style="text-align: center; color: #666; font-size: 14px;">It only takes a minute!</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getVendorNewBookingTemplate(booking: any): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #3b82f6; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .booking-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #3b82f6; }
                    .button { display: inline-block; padding: 12px 30px; background: #3b82f6; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🔔 New Booking!</h1>
                    </div>
                    <div class="content">
                        <p>You have received a new booking!</p>
                        
                        <div class="booking-box">
                            <h3>Booking Details</h3>
                            <p><strong>Booking ID:</strong> #${booking._id.toString().slice(-8).toUpperCase()}</p>
                            <p><strong>Event Date:</strong> ${new Date(booking.eventDate).toLocaleDateString('en-IN')}</p>
                            <p><strong>Amount:</strong> ₹${booking.totalAmount.toLocaleString('en-IN')}</p>
                        </div>
                        
                        <center>
                            <a href="${process.env.FRONTEND_URL || 'https://eventhub.com'}/vendor/bookings/${booking._id}" class="button">View Booking</a>
                        </center>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getBookingCancellationTemplate(user: IUser, booking: any, reason?: string): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #ef4444; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .notice { background: #fee2e2; border-left: 4px solid #ef4444; padding: 20px; margin: 20px 0; border-radius: 5px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>❌ Booking Cancelled</h1>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        
                        <div class="notice">
                            <p><strong>Your booking has been cancelled.</strong></p>
                            <p><strong>Booking ID:</strong> #${booking._id.toString().slice(-8).toUpperCase()}</p>
                            ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
                        </div>
                        
                        <p>If you paid for this booking, a refund will be processed according to our refund policy.</p>
                        <p>If you have any questions, please contact our support team.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getRefundConfirmationTemplate(user: IUser, payment: IPayment, refundAmount: number): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #10b981; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .refund-box { background: #d1fae5; border-left: 4px solid #10b981; padding: 20px; margin: 20px 0; border-radius: 5px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>💰 Refund Processed</h1>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        
                        <div class="refund-box">
                            <h3>Refund Details</h3>
                            <p><strong>Refund Amount:</strong> ₹${refundAmount.toLocaleString('en-IN')}</p>
                            <p><strong>Original Payment:</strong> ₹${payment.amount.toLocaleString('en-IN')}</p>
                            <p><strong>Payment Method:</strong> ${payment.method?.toUpperCase() || 'N/A'}</p>
                        </div>
                        
                        <p>The refund has been initiated and will be credited to your original payment method within 5-7 business days.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    private getWelcomeEmailTemplate(user: IUser): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                    .feature { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
                    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>👋 Welcome to EventHub!</h1>
                        <p>Your journey to amazing events starts here</p>
                    </div>
                    <div class="content">
                        <p>Hi ${user.name || 'there'},</p>
                        <p>Thank you for joining EventHub! We're excited to help you create unforgettable events.</p>
                        
                        <h3>What you can do:</h3>
                        <div class="feature">🔍 <strong>Discover</strong> - Browse thousands of verified vendors</div>
                        <div class="feature">📅 <strong>Book</strong> - Secure your favorite services instantly</div>
                        <div class="feature">💳 <strong>Pay</strong> - Safe and secure payment processing</div>
                        <div class="feature">⭐ <strong>Review</strong> - Share your experiences</div>
                        
                        <center>
                            <a href="${process.env.FRONTEND_URL || 'https://eventhub.com'}/explore" class="button">Start Exploring</a>
                        </center>
                        
                        <p style="text-align: center; color: #666; margin-top: 30px;">Need help? We're here for you 24/7!</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }
}

export const emailService = new EmailService();
