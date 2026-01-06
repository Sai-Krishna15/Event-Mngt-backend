import mongoose, { Document, Schema } from 'mongoose';

export enum AdminAction {
    USER_BAN = 'user_ban',
    USER_UNBAN = 'user_unban',
    USER_DELETE = 'user_delete',
    VENDOR_KYC_APPROVE = 'vendor_kyc_approve',
    VENDOR_KYC_REJECT = 'vendor_kyc_reject',
    VENDOR_SUSPEND = 'vendor_suspend',
    VENDOR_ACTIVATE = 'vendor_activate',
    REVIEW_APPROVE = 'review_approve',
    REVIEW_REJECT = 'review_reject',
    REVIEW_DELETE = 'review_delete',
    BOOKING_CANCEL = 'booking_cancel',
    SUBSCRIPTION_MODIFY = 'subscription_modify',
}

export interface IAdminLog extends Document {
    adminId: mongoose.Types.ObjectId;
    adminName: string;
    action: AdminAction;
    targetType: string;
    targetId: mongoose.Types.ObjectId;
    details: Record<string, any>;
    timestamp: Date;
    createdAt: Date;
}

const adminLogSchema = new Schema<IAdminLog>(
    {
        adminId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        adminName: {
            type: String,
            required: true,
        },
        action: {
            type: String,
            enum: Object.values(AdminAction),
            required: true,
            index: true,
        },
        targetType: {
            type: String,
            required: true,
            enum: ['user', 'vendor', 'review', 'booking', 'subscription', 'service'],
        },
        targetId: {
            type: Schema.Types.ObjectId,
            required: true,
            index: true,
        },
        details: {
            type: Schema.Types.Mixed,
            default: {},
        },
        timestamp: {
            type: Date,
            default: Date.now,
            index: true,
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
adminLogSchema.index({ adminId: 1, timestamp: -1 });
adminLogSchema.index({ action: 1, timestamp: -1 });
adminLogSchema.index({ targetType: 1, targetId: 1 });

export const AdminLog = mongoose.model<IAdminLog>('AdminLog', adminLogSchema);
