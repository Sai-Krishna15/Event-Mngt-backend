import mongoose, { Document, Schema } from 'mongoose';

export enum ServiceCategory {
    HALL = 'hall',
    CATERING = 'catering',
    DECORATION = 'decoration',
    LIGHTING = 'lighting',
    PHOTOGRAPHY = 'photography',
    STAFF = 'staff',
}

export enum PriceType {
    FIXED = 'fixed',
    PER_PERSON = 'per_person',
    PER_HOUR = 'per_hour',
}

export interface IService extends Document {
    vendorId: mongoose.Types.ObjectId;
    category: ServiceCategory;
    name: string;
    description: string;
    priceType: PriceType;
    basePrice: number;
    photos: string[];
    capacity?: number;
    packageDetails: any;
    isActive: boolean;
    city: string;
    rating: number;
    reviewCount: number;
    createdAt: Date;
    updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
    {
        vendorId: {
            type: Schema.Types.ObjectId,
            ref: 'VendorProfile',
            required: true,
            index: true,
        },
        category: {
            type: String,
            enum: Object.values(ServiceCategory),
            required: true,
            index: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
        },
        priceType: {
            type: String,
            enum: Object.values(PriceType),
            required: true,
        },
        basePrice: {
            type: Number,
            required: true,
            min: 0,
        },
        photos: {
            type: [String],
            default: [],
        },
        capacity: {
            type: Number,
            min: 0,
        },
        packageDetails: {
            type: Schema.Types.Mixed,
            default: {},
        },
        isActive: {
            type: Boolean,
            default: true,
            index: true,
        },
        city: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },
        rating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5,
        },
        reviewCount: {
            type: Number,
            default: 0,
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

serviceSchema.index({ category: 1, city: 1, isActive: 1 });
serviceSchema.index({ vendorId: 1, isActive: 1 });
serviceSchema.index({ rating: -1 });
serviceSchema.index({ basePrice: 1 });

export const Service = mongoose.model<IService>('Service', serviceSchema);
