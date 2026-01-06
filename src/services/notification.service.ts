import { Notification, NotificationType, NotificationPriority } from '../models/Notification.model';
import { NotificationPreference } from '../models/NotificationPreference.model';
import { emailService } from './email.service';
import mongoose from 'mongoose';

/**
 * Notification Service - Orchestrates all notification channels
 * Handles in-app, email, SMS, and push notifications
 */
class NotificationService {
    /**
     * Send notification via all enabled channels
     */
    async sendNotification(
        userId: mongoose.Types.ObjectId | string,
        type: NotificationType,
        data: {
            title: string;
            message: string;
            actionUrl?: string;
            priority?: NotificationPriority;
            relatedEntity?: {
                entityType: string;
                entityId: mongoose.Types.ObjectId;
            };
            emailData?: any;
        }
    ): Promise<void> {
        try {
            // Get user preferences
            const preferences = await this.getUserPreferences(userId.toString());

            // Check quiet hours
            if (preferences && preferences.isQuietHours()) {
                console.log('⏰ Quiet hours active, skipping non-urgent notifications');
                if (data.priority !== NotificationPriority.URGENT) {
                    return;
                }
            }

            // Create in-app notification
            await this.createInAppNotification(userId, type, data);

            // Send email if enabled
            if (preferences?.email.enabled && this.shouldSendEmail(preferences, type)) {
                // Email sending is handled separately by specific methods
                console.log('✅ Email notification queued');
            }

            // SMS and Push would be sent here if configured
            console.log(`✅ Notification sent to user ${userId}`);
        } catch (error) {
            console.error('❌ Error sending notification:', error);
        }
    }

    /**
     * Create in-app notification
     */
    async createInAppNotification(
        userId: mongoose.Types.ObjectId | string,
        type: NotificationType,
        data: {
            title: string;
            message: string;
            actionUrl?: string;
            priority?: NotificationPriority;
            relatedEntity?: {
                entityType: string;
                entityId: mongoose.Types.ObjectId;
            };
            data?: Record<string, any>;
        }
    ): Promise<void> {
        try {
            await Notification.create({
                userId,
                type,
                title: data.title,
                message: data.message,
                actionUrl: data.actionUrl,
                priority: data.priority || NotificationPriority.NORMAL,
                relatedEntity: data.relatedEntity,
                data: data.data || {},
                isRead: false,
            });

            console.log(`✅ In-app notification created for user ${userId}`);
        } catch (error) {
            console.error('❌ Error creating in-app notification:', error);
        }
    }

    /**
     * Get or create user notification preferences
     */
    async getUserPreferences(userId: string): Promise<any> {
        try {
            let preferences = await NotificationPreference.findOne({ userId });

            if (!preferences) {
                // Create default preferences
                preferences = await NotificationPreference.create({ userId });
            }

            return preferences;
        } catch (error) {
            console.error('❌ Error getting user preferences:', error);
            return null;
        }
    }

    /**
     * Check if email should be sent based on preferences
     */
    private shouldSendEmail(preferences: any, type: NotificationType): boolean {
        if (!preferences.email.enabled) return false;

        switch (type) {
            case NotificationType.BOOKING:
                return preferences.email.booking;
            case NotificationType.PAYMENT:
                return preferences.email.payment;
            case NotificationType.REVIEW:
                return preferences.email.review;
            case NotificationType.ADMIN:
                return preferences.email.admin;
            default:
                return true;
        }
    }

    /**
     * Send booking-related notifications
     */
    async sendBookingNotifications(
        booking: any,
        event: 'created' | 'confirmed' | 'cancelled' | 'reminder'
    ): Promise<void> {
        try {
            const user = booking.customerId;

            switch (event) {
                case 'created':
                    // In-app notification
                    await this.createInAppNotification(user._id, NotificationType.BOOKING, {
                        title: '🎉 Booking Confirmed!',
                        message: `Your booking for ${new Date(booking.eventDate).toLocaleDateString()} has been confirmed.`,
                        actionUrl: `/bookings/${booking._id}`,
                        priority: NotificationPriority.HIGH,
                        relatedEntity: {
                            entityType: 'booking',
                            entityId: booking._id,
                        },
                    });

                    // Email notification
                    if (user.email) {
                        await emailService.sendBookingConfirmation(user, booking);
                    }
                    break;

                case 'cancelled':
                    await this.createInAppNotification(user._id, NotificationType.BOOKING, {
                        title: '❌ Booking Cancelled',
                        message: `Your booking has been cancelled.`,
                        actionUrl: `/bookings/${booking._id}`,
                        priority: NotificationPriority.HIGH,
                        relatedEntity: {
                            entityType: 'booking',
                            entityId: booking._id,
                        },
                    });

                    if (user.email) {
                        await emailService.sendBookingCancellation(user, booking);
                    }
                    break;

                case 'reminder':
                    await this.createInAppNotification(user._id, NotificationType.BOOKING, {
                        title: '⏰ Event Reminder',
                        message: `Your event is tomorrow! Don't forget.`,
                        actionUrl: `/bookings/${booking._id}`,
                        priority: NotificationPriority.HIGH,
                        relatedEntity: {
                            entityType: 'booking',
                            entityId: booking._id,
                        },
                    });

                    if (user.email) {
                        await emailService.sendBookingReminder(user, booking);
                    }
                    break;
            }

            console.log(`✅ Booking ${event} notifications sent`);
        } catch (error) {
            console.error('❌ Error sending booking notifications:', error);
        }
    }

    /**
     * Send payment-related notifications
     */
    async sendPaymentNotifications(payment: any, booking: any, event: 'success' | 'failed' | 'refund'): Promise<void> {
        try {
            const user = booking.customerId;

            switch (event) {
                case 'success':
                    await this.createInAppNotification(user._id, NotificationType.PAYMENT, {
                        title: '💳 Payment Successful',
                        message: `Payment of ₹${payment.amount.toLocaleString('en-IN')} received.`,
                        actionUrl: `/payments/${payment._id}`,
                        priority: NotificationPriority.HIGH,
                        relatedEntity: {
                            entityType: 'payment',
                            entityId: payment._id,
                        },
                    });

                    if (user.email) {
                        await emailService.sendPaymentReceipt(user, payment, booking);
                    }
                    break;

                case 'failed':
                    await this.createInAppNotification(user._id, NotificationType.PAYMENT, {
                        title: '❌ Payment Failed',
                        message: `Payment of ₹${payment.amount.toLocaleString('en-IN')} failed. Please try again.`,
                        actionUrl: `/bookings/${booking._id}`,
                        priority: NotificationPriority.URGENT,
                        relatedEntity: {
                            entityType: 'payment',
                            entityId: payment._id,
                        },
                    });
                    break;

                case 'refund':
                    await this.createInAppNotification(user._id, NotificationType.PAYMENT, {
                        title: '💰 Refund Processed',
                        message: `Refund of ₹${payment.refundAmount?.toLocaleString('en-IN') || payment.amount.toLocaleString('en-IN')} has been initiated.`,
                        actionUrl: `/payments/${payment._id}`,
                        priority: NotificationPriority.HIGH,
                        relatedEntity: {
                            entityType: 'payment',
                            entityId: payment._id,
                        },
                    });

                    if (user.email) {
                        await emailService.sendRefundConfirmation(user, payment, payment.refundAmount || payment.amount);
                    }
                    break;
            }

            console.log(`✅ Payment ${event} notifications sent`);
        } catch (error) {
            console.error('❌ Error sending payment notifications:', error);
        }
    }

    /**
     * Send review-related notifications
     */
    async sendReviewNotifications(review: any, event: 'created' | 'response'): Promise<void> {
        try {
            switch (event) {
                case 'created':
                    // Notify vendor of new review
                    const vendor = review.vendorId;
                    await this.createInAppNotification(vendor.userId, NotificationType.REVIEW, {
                        title: '⭐ New Review Received',
                        message: `You received a ${review.overallRating}-star review.`,
                        actionUrl: `/vendor/reviews/${review._id}`,
                        priority: NotificationPriority.NORMAL,
                        relatedEntity: {
                            entityType: 'review',
                            entityId: review._id,
                        },
                    });
                    break;

                case 'response':
                    // Notify customer of vendor response
                    const customer = review.userId;
                    await this.createInAppNotification(customer._id, NotificationType.REVIEW, {
                        title: '💬 Vendor Responded',
                        message: `The vendor responded to your review.`,
                        actionUrl: `/reviews/${review._id}`,
                        priority: NotificationPriority.NORMAL,
                        relatedEntity: {
                            entityType: 'review',
                            entityId: review._id,
                        },
                    });
                    break;
            }

            console.log(`✅ Review ${event} notifications sent`);
        } catch (error) {
            console.error('❌ Error sending review notifications:', error);
        }
    }

    /**
     * Send review request after booking completion
     */
    async sendReviewRequest(booking: any): Promise<void> {
        try {
            const user = booking.customerId;

            await this.createInAppNotification(user._id, NotificationType.REVIEW, {
                title: '⭐ How was your experience?',
                message: 'Share your feedback and help others make informed decisions.',
                actionUrl: `/bookings/${booking._id}/review`,
                priority: NotificationPriority.LOW,
                relatedEntity: {
                    entityType: 'booking',
                    entityId: booking._id,
                },
            });

            if (user.email) {
                await emailService.sendReviewRequest(user, booking);
            }

            console.log('✅ Review request sent');
        } catch (error) {
            console.error('❌ Error sending review request:', error);
        }
    }

    /**
     * Mark notification as read
     */
    async markAsRead(notificationId: string): Promise<void> {
        try {
            await Notification.findByIdAndUpdate(notificationId, {
                isRead: true,
                readAt: new Date(),
            });
        } catch (error) {
            console.error('❌ Error marking notification as read:', error);
        }
    }

    /**
     * Mark all notifications as read for a user
     */
    async markAllAsRead(userId: string): Promise<void> {
        try {
            await Notification.updateMany(
                { userId, isRead: false },
                {
                    isRead: true,
                    readAt: new Date(),
                }
            );
        } catch (error) {
            console.error('❌ Error marking all notifications as read:', error);
        }
    }

    /**
     * Get unread notification count
     */
    async getUnreadCount(userId: string): Promise<number> {
        try {
            return await Notification.countDocuments({ userId, isRead: false });
        } catch (error) {
            console.error('❌ Error getting unread count:', error);
            return 0;
        }
    }
}

export const notificationService = new NotificationService();
