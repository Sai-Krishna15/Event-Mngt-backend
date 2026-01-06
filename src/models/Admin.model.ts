import mongoose, { Document, Schema } from 'mongoose';

export interface IAdmin extends Document {
    _id: mongoose.Types.ObjectId;
    name: string;
    phone: string;
    email: string;
    role: 'super_admin' | 'admin' | 'sub_admin';
    permissions: {
        customers: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        vendors: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        services: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        bookings: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        reviews: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        revenue: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        analytics: { read: boolean; write: boolean; edit: boolean; delete: boolean };
        settings: { read: boolean; write: boolean; edit: boolean; delete: boolean };
    };
    isActive: boolean;
    createdBy?: mongoose.Types.ObjectId;
    createdAt: Date;
    lastLogin?: Date;
    loginAttempts: number;
    blockedUntil?: Date;
}

const adminSchema = new Schema<IAdmin>({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    phone: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    role: {
        type: String,
        enum: ['super_admin', 'admin', 'sub_admin'],
        default: 'sub_admin',
    },
    permissions: {
        customers: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        vendors: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        services: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        bookings: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        reviews: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        revenue: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        analytics: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
        settings: {
            read: { type: Boolean, default: false },
            write: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false },
        },
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'Admin',
    },
    lastLogin: {
        type: Date,
    },
    loginAttempts: {
        type: Number,
        default: 0,
    },
    blockedUntil: {
        type: Date,
    },
}, {
    timestamps: true,
});

// Index for quick lookups

adminSchema.index({ role: 1 });

// Super Admin gets all permissions
adminSchema.pre('save', function (next) {
    if (this.role === 'super_admin') {
        const allPermissions = {
            read: true,
            write: true,
            edit: true,
            delete: true,
        };
        this.permissions = {
            customers: { ...allPermissions },
            vendors: { ...allPermissions },
            services: { ...allPermissions },
            bookings: { ...allPermissions },
            reviews: { ...allPermissions },
            revenue: { ...allPermissions },
            analytics: { ...allPermissions },
            settings: { ...allPermissions },
        };
    }
    next();
});

export const Admin = mongoose.model<IAdmin>('Admin', adminSchema);
