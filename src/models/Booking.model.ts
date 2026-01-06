import mongoose, { Document, Schema } from 'mongoose';

export enum BookingStatus {
    PENDING_VENDOR = 'pending_vendor',
    CONFIRMED = 'confirmed',
    PARTIAL_CONFIRMED = 'partial_confirmed',
    CANCELLED = 'cancelled',
    COMPLETED = 'completed',
}

export enum VendorConfirmationStatus {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    REJECTED = 'rejected',
}

export interface IBookingItem {
    serviceId: mongoose.Types.ObjectId;
    vendorId: mongoose.Types.ObjectId;
    serviceName: string;
    quantity: number;
    selectedSlots: string[];
    price: number;
}

export interface IVendorConfirmation {
    vendorId: mongoose.Types.ObjectId;
    status: VendorConfirmationStatus;
    confirmedAt?: Date;
    rejectionReason?: string;
}

export interface IBooking extends Document {
    bookingId: string;
    cartId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    status: BookingStatus;
    eventDate: Date;
    eventTime: string;
    guestCount: number;
    items: IBookingItem[];
    subtotal: number;
    commission: number;
    total: number;
    advancePaid: number;
    advancePaymentId?: mongoose.Types.ObjectId;
    remainingAmount: number;
    finalPaymentId?: mongoose.Types.ObjectId;
    vendorConfirmations: IVendorConfirmation[];
    cancellationReason?: string;
    cancelledAt?: Date;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
    {
        bookingId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        cartId: {
            type: Schema.Types.ObjectId,
            ref: 'Cart',
            required: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        status: {
            type: String,
            enum: Object.values(BookingStatus),
            default: BookingStatus.PENDING_VENDOR,
            index: true,
        },
        eventDate: {
            type: Date,
            required: true,
            index: true,
        },
        eventTime: {
            type: String,
            required: true,
        },
        guestCount: {
            type: Number,
            required: true,
        },
        items: [{
            serviceId: {
                type: Schema.Types.ObjectId,
                ref: 'Service',
                required: true,
            },
            vendorId: {
                type: Schema.Types.ObjectId,
                ref: 'VendorProfile',
                required: true,
            },
            serviceName: String,
            quantity: Number,
            selectedSlots: [String],
            price: Number,
        }],
        subtotal: {
            type: Number,
            required: true,
        },
        commission: {
            type: Number,
            required: true,
        },
        total: {
            type: Number,
            required: true,
        },
        advancePaid: {
            type: Number,
            required: true,
            default: 0,
        },
        advancePaymentId: {
            type: Schema.Types.ObjectId,
            ref: 'Payment',
        },
        remainingAmount: {
            type: Number,
            required: true,
        },
        finalPaymentId: {
            type: Schema.Types.ObjectId,
            ref: 'Payment',
        },
        vendorConfirmations: [{
            vendorId: {
                type: Schema.Types.ObjectId,
                ref: 'VendorProfile',
                required: true,
            },
            status: {
                type: String,
                enum: Object.values(VendorConfirmationStatus),
                default: VendorConfirmationStatus.PENDING,
            },
            confirmedAt: Date,
            rejectionReason: String,
        }],
        cancellationReason: String,
        cancelledAt: Date,
        completedAt: Date,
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

// Auto-generate bookingId
bookingSchema.pre('save', function (next) {
    if (!this.bookingId) {
        this.bookingId = `BK${Date.now()}${Math.floor(Math.random() * 1000)}`;
    }
    next();
});

bookingSchema.index({ userId: 1, status: 1 });


export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
