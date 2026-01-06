import mongoose, { Document, Schema } from 'mongoose';

export enum PaymentType {
    ADVANCE = 'advance',
    FINAL = 'final',
}

export enum PaymentStatus {
    PENDING = 'pending',
    SUCCESS = 'success',
    FAILED = 'failed',
    REFUNDED = 'refunded',
}

export interface IPayment extends Document {
    bookingId?: mongoose.Types.ObjectId;
    subscriptionId?: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    vendorId?: mongoose.Types.ObjectId;
    amount: number;
    currency: string;
    type: PaymentType;
    status: PaymentStatus;
    gateway: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    gatewaySignature?: string;
    method?: string;
    refundId?: string;
    refundAmount?: number;
    refundStatus?: 'pending' | 'processed' | 'failed';
    failureReason?: string;
    metadata?: Record<string, any>;
    razorpayResponse?: Record<string, any>;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
    {
        bookingId: {
            type: Schema.Types.ObjectId,
            ref: 'Booking',
            index: true,
        },
        subscriptionId: {
            type: Schema.Types.ObjectId,
            ref: 'Subscription',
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
            index: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 0,
        },
        currency: {
            type: String,
            default: 'INR',
            required: true,
        },
        type: {
            type: String,
            enum: Object.values(PaymentType),
            required: true,
        },
        status: {
            type: String,
            enum: Object.values(PaymentStatus),
            default: PaymentStatus.PENDING,
            index: true,
        },
        gateway: {
            type: String,
            default: 'razorpay',
        },
        gatewayOrderId: {
            type: String,
            sparse: true,
            index: true,
        },
        gatewayPaymentId: {
            type: String,
            sparse: true,
        },
        gatewaySignature: {
            type: String,
        },
        method: {
            type: String,
        },
        refundId: {
            type: String,
        },
        refundAmount: {
            type: Number,
            min: 0,
        },
        refundStatus: {
            type: String,
            enum: ['pending', 'processed', 'failed'],
        },
        failureReason: {
            type: String,
        },
        metadata: {
            type: Schema.Types.Mixed,
            default: {},
        },
        razorpayResponse: {
            type: Schema.Types.Mixed,
        },
        completedAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform: function (doc, ret) {
                delete ret.__v;
                delete ret.gatewaySignature; // Don't expose signature
                delete ret.razorpayResponse; // Don't expose full response
                return ret;
            },
        },
    }
);


paymentSchema.index({ bookingId: 1, type: 1 });
paymentSchema.index({ subscriptionId: 1, type: 1 });

paymentSchema.index({ vendorId: 1, status: 1 });
paymentSchema.index({ userId: 1, status: 1 });

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
