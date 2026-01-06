import mongoose, { Document, Schema } from 'mongoose';

export interface ICartItem {
    _id?: mongoose.Types.ObjectId;
    serviceId: mongoose.Types.ObjectId;
    vendorId: mongoose.Types.ObjectId;
    serviceName: string;
    quantity: number;
    selectedSlots: string[];
    price: number;
}

export interface ICart extends Document {
    userId: mongoose.Types.ObjectId;
    eventDate: Date;
    eventTime: string;
    guestCount: number;
    budget?: number;
    items: ICartItem[];
    subtotal: number;
    commission: number;
    total: number;
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const cartSchema = new Schema<ICart>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        eventDate: {
            type: Date,
            required: true,
        },
        eventTime: {
            type: String,
            required: true,
        },
        guestCount: {
            type: Number,
            required: true,
            min: 1,
        },
        budget: {
            type: Number,
            min: 0,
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
            serviceName: { type: String, required: true },
            quantity: { type: Number, required: true, min: 1 },
            selectedSlots: [String],
            price: { type: Number, required: true, min: 0 },
        }],
        subtotal: {
            type: Number,
            required: true,
            default: 0,
        },
        commission: {
            type: Number,
            required: true,
            default: 0,
        },
        total: {
            type: Number,
            required: true,
            default: 0,
        },
        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 }, // TTL index - auto-delete expired carts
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



export const Cart = mongoose.model<ICart>('Cart', cartSchema);
