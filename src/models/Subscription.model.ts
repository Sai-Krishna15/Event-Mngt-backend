import mongoose, { Document, Schema } from 'mongoose';

export enum SubscriptionTier {
    BASIC = 'basic',
    PRO = 'pro',
    ULTRA_PRO = 'ultra_pro',
}

export enum SubscriptionStatus {
    ACTIVE = 'active',
    EXPIRED = 'expired',
    CANCELLED = 'cancelled',
    PENDING = 'pending',
}

export interface IPaymentRecord {
    amount: number;
    paymentDate: Date;
    paymentMethod: string;
    transactionId?: string;
    status: 'success' | 'failed' | 'pending';
}

export interface ISubscriptionFeatures {
    maxServices: number;
    analytics: 'basic' | 'advanced' | 'premium';
    support: 'standard' | 'priority' | '24/7';
    featuredListing: boolean;
    topPlacement: boolean;
    customBranding: boolean;
}

export interface ISubscription extends Document {
    vendorId: mongoose.Types.ObjectId;
    tier: SubscriptionTier;
    status: SubscriptionStatus;
    startDate: Date;
    endDate: Date;
    autoRenew: boolean;
    paymentHistory: IPaymentRecord[];
    features: ISubscriptionFeatures;
    createdAt: Date;
    updatedAt: Date;
}

// Subscription tier configurations
export const SUBSCRIPTION_PLANS = {
    [SubscriptionTier.BASIC]: {
        name: 'Basic',
        price: 5000,
        currency: 'INR',
        duration: 30, // days
        features: {
            maxServices: 5,
            analytics: 'basic' as const,
            support: 'standard' as const,
            featuredListing: false,
            topPlacement: false,
            customBranding: false,
        },
        description: 'Perfect for getting started',
    },
    [SubscriptionTier.PRO]: {
        name: 'Pro',
        price: 10000,
        currency: 'INR',
        duration: 30, // days
        features: {
            maxServices: 15,
            analytics: 'advanced' as const,
            support: 'priority' as const,
            featuredListing: true,
            topPlacement: false,
            customBranding: false,
        },
        description: 'For growing businesses',
    },
    [SubscriptionTier.ULTRA_PRO]: {
        name: 'Ultra Pro',
        price: 20000,
        currency: 'INR',
        duration: 30, // days
        features: {
            maxServices: -1, // unlimited
            analytics: 'premium' as const,
            support: '24/7' as const,
            featuredListing: true,
            topPlacement: true,
            customBranding: true,
        },
        description: 'For enterprise-level vendors',
    },
};

const subscriptionSchema = new Schema<ISubscription>(
    {
        vendorId: {
            type: Schema.Types.ObjectId,
            ref: 'VendorProfile',
            required: true,
            index: true,
        },
        tier: {
            type: String,
            enum: Object.values(SubscriptionTier),
            required: true,
            default: SubscriptionTier.BASIC,
        },
        status: {
            type: String,
            enum: Object.values(SubscriptionStatus),
            default: SubscriptionStatus.PENDING,
            required: true,
        },
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
            required: true,
        },
        autoRenew: {
            type: Boolean,
            default: false,
        },
        paymentHistory: [
            {
                amount: { type: Number, required: true },
                paymentDate: { type: Date, required: true },
                paymentMethod: { type: String, required: true },
                transactionId: { type: String },
                status: {
                    type: String,
                    enum: ['success', 'failed', 'pending'],
                    required: true,
                },
            },
        ],
        features: {
            maxServices: { type: Number, required: true },
            analytics: {
                type: String,
                enum: ['basic', 'advanced', 'premium'],
                required: true,
            },
            support: {
                type: String,
                enum: ['standard', 'priority', '24/7'],
                required: true,
            },
            featuredListing: { type: Boolean, default: false },
            topPlacement: { type: Boolean, default: false },
            customBranding: { type: Boolean, default: false },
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

// Indexes for performance
subscriptionSchema.index({ vendorId: 1, status: 1 });
subscriptionSchema.index({ endDate: 1 });
subscriptionSchema.index({ tier: 1 });

// Method to check if subscription is active
subscriptionSchema.methods.isActive = function (): boolean {
    return this.status === SubscriptionStatus.ACTIVE && this.endDate > new Date();
};

// Method to check if subscription has expired
subscriptionSchema.methods.hasExpired = function (): boolean {
    return this.endDate < new Date();
};

// Static method to get active subscription for a vendor
subscriptionSchema.statics.getActiveSubscription = async function (
    vendorId: mongoose.Types.ObjectId
) {
    return this.findOne({
        vendorId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
    });
};

export const Subscription = mongoose.model<ISubscription>('Subscription', subscriptionSchema);
