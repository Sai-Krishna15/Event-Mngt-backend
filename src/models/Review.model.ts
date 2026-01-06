import mongoose, { Document, Schema } from 'mongoose';

export enum ModerationStatus {
    PENDING = 'pending',
    APPROVED = 'approved',
    REJECTED = 'rejected',
}

export interface IRatings {
    serviceQuality: number;
    communication: number;
    valueForMoney: number;
    professionalism: number;
}

export interface IVendorResponse {
    comment: string;
    respondedAt: Date;
    respondedBy: mongoose.Types.ObjectId;
}

export interface IReview extends Document {
    bookingId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    vendorId: mongoose.Types.ObjectId;
    serviceId?: mongoose.Types.ObjectId;
    overallRating: number;
    ratings: IRatings;
    title: string;
    comment: string;
    photos: string[];
    isVerified: boolean;
    vendorResponse?: IVendorResponse;
    helpfulVotes: number;
    helpfulVoters: mongoose.Types.ObjectId[];
    flagged: boolean;
    flagReason?: string;
    moderationStatus: ModerationStatus;
    isEdited: boolean;
    editedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
    {
        bookingId: {
            type: Schema.Types.ObjectId,
            ref: 'Booking',
            required: true,
            index: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        vendorId: {
            type: Schema.Types.ObjectId,
            ref: 'VendorProfile',
            required: true,
            index: true,
        },
        serviceId: {
            type: Schema.Types.ObjectId,
            ref: 'Service',
            index: true,
        },
        overallRating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            index: true,
        },
        ratings: {
            serviceQuality: {
                type: Number,
                required: true,
                min: 1,
                max: 5,
            },
            communication: {
                type: Number,
                required: true,
                min: 1,
                max: 5,
            },
            valueForMoney: {
                type: Number,
                required: true,
                min: 1,
                max: 5,
            },
            professionalism: {
                type: Number,
                required: true,
                min: 1,
                max: 5,
            },
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },
        comment: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
        photos: {
            type: [String],
            default: [],
            validate: {
                validator: function (photos: string[]) {
                    return photos.length <= 5;
                },
                message: 'Maximum 5 photos allowed per review',
            },
        },
        isVerified: {
            type: Boolean,
            default: true,
        },
        vendorResponse: {
            comment: {
                type: String,
                trim: true,
                maxlength: 500,
            },
            respondedAt: Date,
            respondedBy: {
                type: Schema.Types.ObjectId,
                ref: 'User',
            },
        },
        helpfulVotes: {
            type: Number,
            default: 0,
        },
        helpfulVoters: [{
            type: Schema.Types.ObjectId,
            ref: 'User',
        }],
        flagged: {
            type: Boolean,
            default: false,
        },
        flagReason: {
            type: String,
            trim: true,
        },
        moderationStatus: {
            type: String,
            enum: Object.values(ModerationStatus),
            default: ModerationStatus.APPROVED,
            index: true,
        },
        isEdited: {
            type: Boolean,
            default: false,
        },
        editedAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform: function (doc, ret) {
                delete ret.__v;
                delete ret.helpfulVoters; // Don't expose voter IDs
                return ret;
            },
        },
    }
);

// Indexes for performance
reviewSchema.index({ vendorId: 1, createdAt: -1 });
reviewSchema.index({ serviceId: 1, createdAt: -1 });
reviewSchema.index({ userId: 1, bookingId: 1 }, { unique: true }); // One review per booking
reviewSchema.index({ overallRating: -1 });
reviewSchema.index({ moderationStatus: 1, createdAt: -1 });
reviewSchema.index({ flagged: 1 });

// Method to check if user can edit review (within 7 days)
reviewSchema.methods.canEdit = function (): boolean {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return this.createdAt > sevenDaysAgo;
};

// Method to check if vendor has responded
reviewSchema.methods.hasVendorResponse = function (): boolean {
    return !!this.vendorResponse?.comment;
};

export const Review = mongoose.model<IReview>('Review', reviewSchema);
