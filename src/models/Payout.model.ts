import mongoose, { Document, Schema } from 'mongoose';

export enum PayoutStatus {
    PENDING = 'pending',
    PROCESSING = 'processing',
    COMPLETED = 'completed',
    FAILED = 'failed',
}

export interface IPayoutBankDetails {
    accountNumber: string;
    ifscCode: string;
    accountHolderName: string;
    bankName: string;
}

export interface IPayout extends Document {
    bookingId: mongoose.Types.ObjectId;
    vendorId: mongoose.Types.ObjectId;
    amount: number;
    commission: number;
    status: PayoutStatus;
    bankDetails: IPayoutBankDetails;
    transferId?: string;
    scheduledDate: Date;
    processedAt?: Date;
    failureReason?: string;
    createdAt: Date;
    updatedAt: Date;
}

const payoutSchema = new Schema<IPayout>(
    {
        bookingId: {
            type: Schema.Types.ObjectId,
            ref: 'Booking',
            required: true,
            index: true,
        },
        vendorId: {
            type: Schema.Types.ObjectId,
            ref: 'VendorProfile',
            required: true,
            index: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 0,
        },
        commission: {
            type: Number,
            required: true,
            min: 0,
        },
        status: {
            type: String,
            enum: Object.values(PayoutStatus),
            default: PayoutStatus.PENDING,
            index: true,
        },
        bankDetails: {
            accountNumber: { type: String, required: true },
            ifscCode: { type: String, required: true },
            accountHolderName: { type: String, required: true },
            bankName: { type: String, required: true },
        },
        transferId: {
            type: String,
        },
        scheduledDate: {
            type: Date,
            required: true,
            index: true,
        },
        processedAt: {
            type: Date,
        },
        failureReason: {
            type: String,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform: function (doc, ret) {
                delete ret.__v;
                // Partially mask account number
                if (ret.bankDetails && ret.bankDetails.accountNumber) {
                    const accNum = ret.bankDetails.accountNumber;
                    ret.bankDetails.accountNumber = `****${accNum.slice(-4)}`;
                }
                return ret;
            },
        },
    }
);

payoutSchema.index({ vendorId: 1, status: 1 });
payoutSchema.index({ scheduledDate: 1 });

export const Payout = mongoose.model<IPayout>('Payout', payoutSchema);
