import mongoose, { Document, Schema } from 'mongoose';

export interface IAuditLog extends Document {
    adminId: mongoose.Types.ObjectId;
    adminEmail: string;
    adminName: string;
    adminRole: string;
    action: string;
    resourceType: string;
    resourceId: string;
    previousState?: any;
    newState?: any;
    changes?: Record<string, { old: any; new: any }>;
    reason?: string;
    ipAddress: string;
    userAgent: string;
    status: 'success' | 'failed';
    errorMessage?: string;
    timestamp: Date;
}

const auditLogSchema = new Schema<IAuditLog>({
    adminId: {
        type: Schema.Types.ObjectId,
        ref: 'Admin',
        required: true,
    },
    adminEmail: {
        type: String,
        required: true,
    },
    adminName: {
        type: String,
        required: true,
    },
    adminRole: {
        type: String,
        required: true,
    },
    action: {
        type: String,
        required: true,
    },
    resourceType: {
        type: String,
        required: true,
    },
    resourceId: {
        type: String,
        required: true,
    },
    previousState: {
        type: Schema.Types.Mixed,
    },
    newState: {
        type: Schema.Types.Mixed,
    },
    changes: {
        type: Map,
        of: Schema.Types.Mixed,
    },
    reason: {
        type: String,
    },
    ipAddress: {
        type: String,
        required: true,
    },
    userAgent: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ['success', 'failed'],
        required: true,
    },
    errorMessage: {
        type: String,
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: false,
});

// Indexes for efficient querying
auditLogSchema.index({ adminId: 1, timestamp: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ action: 1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
