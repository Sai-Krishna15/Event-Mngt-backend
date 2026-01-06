import mongoose, { Document, Schema } from 'mongoose';

export enum UserRole {
    CUSTOMER = 'customer',
    VENDOR = 'vendor',
    ADMIN = 'admin',
}

export enum AdminPermission {
    SUPER_ADMIN = 'super_admin',
    MODERATOR = 'moderator',
    ANALYST = 'analyst',
}

export interface IUser extends Document {
    phone: string;
    name?: string;
    email?: string;
    role: UserRole;
    verified: boolean;
    fcmToken?: string;
    adminPermission?: AdminPermission;
    lastLogin?: Date;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<IUser>(
    {
        phone: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },
        name: {
            type: String,
            trim: true,
        },
        email: {
            type: String,
            trim: true,
            lowercase: true,
        },
        role: {
            type: String,
            enum: Object.values(UserRole),
            default: UserRole.CUSTOMER,
            required: true,
        },
        verified: {
            type: Boolean,
            default: false,
        },
        fcmToken: {
            type: String,
            default: null,
        },
        adminPermission: {
            type: String,
            enum: Object.values(AdminPermission),
        },
        lastLogin: {
            type: Date,
        },
        isActive: {
            type: Boolean,
            default: true,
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


userSchema.index({ role: 1 });

export const User = mongoose.model<IUser>('User', userSchema);
