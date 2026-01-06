import mongoose, { Document, Schema } from 'mongoose';

export enum SlotStatus {
    AVAILABLE = 'available',
    BOOKED = 'booked',
    BLOCKED = 'blocked',
}

export interface ITimeSlot {
    startTime: string;
    endTime: string;
    status: SlotStatus;
}

export interface IAvailability extends Document {
    serviceId: mongoose.Types.ObjectId;
    date: Date;
    isFullDayService: boolean;
    slots: ITimeSlot[];
    createdAt: Date;
    updatedAt: Date;
}

const availabilitySchema = new Schema<IAvailability>(
    {
        serviceId: {
            type: Schema.Types.ObjectId,
            ref: 'Service',
            required: true,
            index: true,
        },
        date: {
            type: Date,
            required: true,
            index: true,
        },
        isFullDayService: {
            type: Boolean,
            default: true,
        },
        slots: [{
            startTime: { type: String, required: true },
            endTime: { type: String, required: true },
            status: {
                type: String,
                enum: Object.values(SlotStatus),
                default: SlotStatus.AVAILABLE,
            },
        }],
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

availabilitySchema.index({ serviceId: 1, date: 1 }, { unique: true });


export const Availability = mongoose.model<IAvailability>('Availability', availabilitySchema);
