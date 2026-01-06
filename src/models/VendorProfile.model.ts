import mongoose, { Document, Schema } from 'mongoose';

export enum KYCStatus {
    PENDING = 'pending',
    APPROVED = 'approved',
    REJECTED = 'rejected',
}

export interface IVendorProfile extends Document {
    userId: mongoose.Types.ObjectId;
    businessName: string;
    gstin: string;
    pan: string;
    kycStatus: KYCStatus;
    kycDocuments: string[];
    kycRejectionReason?: string;
    services: mongoose.Types.ObjectId[];
    rating: number;
    totalBookings: number;
    totalReviews: number;
    ratingBreakdown?: {
        serviceQuality: number;
        communication: number;
        valueForMoney: number;
        professionalism: number;
    };
    bankDetails: {
        accountNumber: string;
        ifscCode: string;
        accountHolderName: string;
        bankName: string;
    };
    address: {
        street: string;
        city: string;
        state: string;
        pincode: string;
    };
    contactEmail?: string;
    isActive: boolean;
    subscriptionId?: mongoose.Types.ObjectId;
    subscriptionTier?: string;
    subscriptionStatus?: string;
    createdAt: Date;
    updatedAt: Date;
}

const vendorProfileSchema = new Schema<IVendorProfile>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
            index: true,
        },
        businessName: {
            type: String,
            required: true,
            trim: true,
        },
        gstin: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        pan: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        kycStatus: {
            type: String,
            enum: Object.values(KYCStatus),
            default: KYCStatus.PENDING,
        },
        kycDocuments: {
            type: [String],
            default: [],
        },
        kycRejectionReason: {
            type: String,
            default: null,
        },
        services: [{
            type: Schema.Types.ObjectId,
            ref: 'Service',
        }],
        rating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5,
        },
        totalBookings: {
            type: Number,
            default: 0,
        },
        totalReviews: {
            type: Number,
            default: 0,
        },
        ratingBreakdown: {
            serviceQuality: { type: Number, default: 0, min: 0, max: 5 },
            communication: { type: Number, default: 0, min: 0, max: 5 },
            valueForMoney: { type: Number, default: 0, min: 0, max: 5 },
            professionalism: { type: Number, default: 0, min: 0, max: 5 },
        },
        bankDetails: {
            accountNumber: { type: String, required: true },
            ifscCode: { type: String, required: true },
            accountHolderName: { type: String, required: true },
            bankName: { type: String, required: true },
        },
        address: {
            street: { type: String, required: true },
            city: { type: String, required: true },
            state: { type: String, required: true },
            pincode: { type: String, required: true },
        },
        contactEmail: {
            type: String,
            trim: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        subscriptionId: {
            type: Schema.Types.ObjectId,
            ref: 'Subscription',
            default: null,
        },
        subscriptionTier: {
            type: String,
            default: null,
        },
        subscriptionStatus: {
            type: String,
            default: null,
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


vendorProfileSchema.index({ kycStatus: 1 });
vendorProfileSchema.index({ 'address.city': 1 });
vendorProfileSchema.index({ rating: -1 });
vendorProfileSchema.index({ subscriptionId: 1 });
vendorProfileSchema.index({ subscriptionStatus: 1 });
vendorProfileSchema.index({ subscriptionTier: 1 });

export const VendorProfile = mongoose.model<IVendorProfile>('VendorProfile', vendorProfileSchema);
