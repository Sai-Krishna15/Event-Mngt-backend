import mongoose, { Document, Schema } from 'mongoose';

export enum NotificationType {
    BOOKING = 'booking',
    PAYMENT = 'payment',
    REVIEW = 'review',
    ADMIN = 'admin',
    SYSTEM = 'system',
}

export enum NotificationPriority {
    LOW = 'low',
    NORMAL = 'normal',
    HIGH = 'high',
    URGENT = 'urgent',
}

export interface INotification extends Document {
    userId: mongoose.Types.ObjectId;
    type: NotificationType;
    title: string;
    message: string;
    relatedEntity?: {
        entityType: string; // 'booking', 'payment', 'review'
        entityId: mongoose.Types.ObjectId;
    };
    actionUrl?: string; // Deep link or web URL
    priority: NotificationPriority;
    isRead: boolean;
    readAt?: Date;
    data?: Record<string, any>; // Additional metadata
    createdAt: Date;
    updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: Object.values(NotificationType),
            required: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
            maxlength: 100,
        },
        message: {
            type: String,
            required: true,
            maxlength: 500,
        },
        relatedEntity: {
            entityType: {
                type: String,
                enum: ['booking', 'payment', 'review', 'subscription', 'vendor'],
            },
            entityId: {
                type: Schema.Types.ObjectId,
            },
        },
        actionUrl: {
            type: String,
            maxlength: 500,
        },
        priority: {
            type: String,
            enum: Object.values(NotificationPriority),
            default: NotificationPriority.NORMAL,
        },
        isRead: {
            type: Boolean,
            default: false,
            index: true,
        },
        readAt: {
            type: Date,
        },
        data: {
            type: Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform: function (doc, ret) {
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Indexes for efficient querying
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ priority: 1, isRead: 1 });

// Auto-delete old read notifications after 30 days
notificationSchema.index(
    { readAt: 1 },
    {
        expireAfterSeconds: 30 * 24 * 60 * 60, // 30 days
        partialFilterExpression: { isRead: true },
    }
);

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
