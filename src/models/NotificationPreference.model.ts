import mongoose, { Document, Schema } from 'mongoose';

export interface INotificationPreference extends Document {
    userId: mongoose.Types.ObjectId;
    email: {
        enabled: boolean;
        booking: boolean;
        payment: boolean;
        review: boolean;
        marketing: boolean;
        admin: boolean;
    };
    sms: {
        enabled: boolean;
        critical: boolean; // Payment, booking confirmation
        reminders: boolean; // Event reminders
        marketing: boolean;
    };
    push: {
        enabled: boolean;
        booking: boolean;
        payment: boolean;
        review: boolean;
        admin: boolean;
    };
    quietHours: {
        enabled: boolean;
        startTime: string; // Format: "HH:MM" (24-hour)
        endTime: string; // Format: "HH:MM" (24-hour)
        timezone: string; // e.g., "Asia/Kolkata"
    };
    createdAt: Date;
    updatedAt: Date;
}

const notificationPreferenceSchema = new Schema<INotificationPreference>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
            index: true,
        },
        email: {
            enabled: {
                type: Boolean,
                default: true,
            },
            booking: {
                type: Boolean,
                default: true,
            },
            payment: {
                type: Boolean,
                default: true,
            },
            review: {
                type: Boolean,
                default: true,
            },
            marketing: {
                type: Boolean,
                default: false,
            },
            admin: {
                type: Boolean,
                default: true,
            },
        },
        sms: {
            enabled: {
                type: Boolean,
                default: true,
            },
            critical: {
                type: Boolean,
                default: true,
            },
            reminders: {
                type: Boolean,
                default: true,
            },
            marketing: {
                type: Boolean,
                default: false,
            },
        },
        push: {
            enabled: {
                type: Boolean,
                default: true,
            },
            booking: {
                type: Boolean,
                default: true,
            },
            payment: {
                type: Boolean,
                default: true,
            },
            review: {
                type: Boolean,
                default: true,
            },
            admin: {
                type: Boolean,
                default: true,
            },
        },
        quietHours: {
            enabled: {
                type: Boolean,
                default: false,
            },
            startTime: {
                type: String,
                default: '22:00',
            },
            endTime: {
                type: String,
                default: '08:00',
            },
            timezone: {
                type: String,
                default: 'Asia/Kolkata',
            },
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

// Method to check if current time is within quiet hours
notificationPreferenceSchema.methods.isQuietHours = function (): boolean {
    if (!this.quietHours.enabled) {
        return false;
    }

    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const start = this.quietHours.startTime;
    const end = this.quietHours.endTime;

    // Handle quiet hours that span midnight
    if (start > end) {
        return currentTime >= start || currentTime < end;
    } else {
        return currentTime >= start && currentTime < end;
    }
};

export const NotificationPreference = mongoose.model<INotificationPreference>(
    'NotificationPreference',
    notificationPreferenceSchema
);
