import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Booking, BookingStatus, VendorConfirmationStatus } from '../models/Booking.model';
import { Cart } from '../models/Cart.model';
import { Availability, SlotStatus } from '../models/Availability.model';
import { Service } from '../models/Service.model';

export class BookingController {
    /**
     * Create booking from cart
     * POST /api/bookings
     */
    static async createBooking(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;

            // Get customer's cart
            const cart = await Cart.findOne({ userId });
            if (!cart || cart.items.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Cart is empty',
                });
            }

            // Validate all services are still available
            for (const item of cart.items) {
                const service = await Service.findOne({ _id: item.serviceId, isActive: true });
                if (!service) {
                    return res.status(400).json({
                        success: false,
                        error: `Service ${item.serviceName} is no longer available`,
                    });
                }

                // Check availability
                const availability = await Availability.findOne({
                    serviceId: item.serviceId,
                    date: cart.eventDate,
                });

                if (!availability) {
                    return res.status(400).json({
                        success: false,
                        error: `Service ${item.serviceName} is not available on selected date`,
                    });
                }

                // Validate slots if selected
                if (item.selectedSlots && item.selectedSlots.length > 0) {
                    const unavailableSlots = availability.slots.filter(
                        (slot) =>
                            item.selectedSlots.includes(`${slot.startTime}-${slot.endTime}`) &&
                            slot.status !== SlotStatus.AVAILABLE
                    );

                    if (unavailableSlots.length > 0) {
                        return res.status(400).json({
                            success: false,
                            error: `Some slots for ${item.serviceName} are no longer available`,
                        });
                    }
                }
            }

            // Create vendor confirmations for each unique vendor
            const uniqueVendors = [...new Set(cart.items.map((item) => item.vendorId.toString()))];
            const vendorConfirmations = uniqueVendors.map((vendorId) => ({
                vendorId,
                status: VendorConfirmationStatus.PENDING,
            }));

            // Create booking
            const booking = new Booking({
                cartId: cart._id,
                userId,
                status: BookingStatus.PENDING_VENDOR,
                eventDate: cart.eventDate,
                eventTime: cart.eventTime,
                guestCount: cart.guestCount,
                items: cart.items,
                subtotal: cart.subtotal,
                commission: cart.commission,
                total: cart.total,
                advancePaid: 0,
                remainingAmount: cart.total,
                vendorConfirmations,
            });

            await booking.save();

            // Update availability - mark slots as booked
            for (const item of cart.items) {
                const availability = await Availability.findOne({
                    serviceId: item.serviceId,
                    date: cart.eventDate,
                });

                if (availability && item.selectedSlots && item.selectedSlots.length > 0) {
                    availability.slots.forEach((slot) => {
                        if (item.selectedSlots.includes(`${slot.startTime}-${slot.endTime}`)) {
                            slot.status = SlotStatus.BOOKED;
                        }
                    });
                    await availability.save();
                }
            }

            // Clear cart
            await Cart.findByIdAndDelete(cart._id);

            // Populate booking details
            await booking.populate('items.serviceId', 'name category photos');
            await booking.populate('items.vendorId', 'businessName rating address.city');

            return res.status(201).json({
                success: true,
                message: 'Booking created successfully',
                data: booking,
            });
        } catch (error) {
            console.error('Create booking error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to create booking',
            });
        }
    }

    /**
     * Get customer's bookings
     * GET /api/bookings?status=pending&page=1&limit=10
     */
    static async getMyBookings(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { status, page = 1, limit = 10 } = req.query;

            const query: any = { userId };
            if (status) {
                query.status = status;
            }

            const pageNum = Number(page);
            const limitNum = Number(limit);
            const skip = (pageNum - 1) * limitNum;

            const [bookings, total] = await Promise.all([
                Booking.find(query)
                    .populate('items.serviceId', 'name category photos')
                    .populate('items.vendorId', 'businessName rating address.city')
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNum),
                Booking.countDocuments(query),
            ]);

            return res.status(200).json({
                success: true,
                data: {
                    bookings,
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        pages: Math.ceil(total / limitNum),
                    },
                },
            });
        } catch (error) {
            console.error('Get my bookings error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch bookings',
            });
        }
    }

    /**
     * Get vendor's bookings
     * GET /api/bookings/vendor?status=pending&page=1&limit=10
     */
    static async getVendorBookings(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { status, page = 1, limit = 10 } = req.query;

            // Find vendor profile
            const { VendorProfile } = await import('../models/VendorProfile.model');
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            const query: any = {
                'items.vendorId': vendorProfile._id,
            };
            if (status) {
                query.status = status;
            }

            const pageNum = Number(page);
            const limitNum = Number(limit);
            const skip = (pageNum - 1) * limitNum;

            const [bookings, total] = await Promise.all([
                Booking.find(query)
                    .populate('userId', 'phone')
                    .populate('items.serviceId', 'name category')
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNum),
                Booking.countDocuments(query),
            ]);

            return res.status(200).json({
                success: true,
                data: {
                    bookings,
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        pages: Math.ceil(total / limitNum),
                    },
                },
            });
        } catch (error) {
            console.error('Get vendor bookings error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch vendor bookings',
            });
        }
    }

    /**
     * Get booking details
     * GET /api/bookings/:id
     */
    static async getBookingDetails(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;

            const booking = await Booking.findById(id)
                .populate('userId', 'phone')
                .populate('items.serviceId', 'name category photos basePrice')
                .populate('items.vendorId', 'businessName rating address contactEmail');

            if (!booking) {
                return res.status(404).json({
                    success: false,
                    error: 'Booking not found',
                });
            }

            // Check ownership (customer or vendor)
            const { VendorProfile } = await import('../models/VendorProfile.model');
            const vendorProfile = await VendorProfile.findOne({ userId });

            const isCustomer = booking.userId.toString() === userId;
            const isVendor = vendorProfile && booking.items.some(
                (item) => item.vendorId.toString() === vendorProfile._id.toString()
            );

            if (!isCustomer && !isVendor) {
                return res.status(403).json({
                    success: false,
                    error: 'Not authorized to view this booking',
                });
            }

            return res.status(200).json({
                success: true,
                data: booking,
            });
        } catch (error) {
            console.error('Get booking details error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch booking details',
            });
        }
    }

    /**
     * Update booking status (vendor)
     * PUT /api/bookings/:id/status
     */
    static async updateBookingStatus(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const { status } = req.body;

            // Find vendor profile
            const { VendorProfile } = await import('../models/VendorProfile.model');
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            const booking = await Booking.findById(id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    error: 'Booking not found',
                });
            }

            // Verify vendor is part of this booking
            const isVendorInBooking = booking.items.some(
                (item) => item.vendorId.toString() === vendorProfile._id.toString()
            );
            if (!isVendorInBooking) {
                return res.status(403).json({
                    success: false,
                    error: 'Not authorized to update this booking',
                });
            }

            // Update vendor confirmation
            const confirmationIndex = booking.vendorConfirmations.findIndex(
                (vc) => vc.vendorId.toString() === vendorProfile._id.toString()
            );

            if (confirmationIndex > -1) {
                if (status === 'accepted') {
                    booking.vendorConfirmations[confirmationIndex].status = VendorConfirmationStatus.ACCEPTED;
                    booking.vendorConfirmations[confirmationIndex].confirmedAt = new Date();
                } else if (status === 'rejected') {
                    booking.vendorConfirmations[confirmationIndex].status = VendorConfirmationStatus.REJECTED;
                    booking.vendorConfirmations[confirmationIndex].rejectionReason = req.body.reason;
                }
            }

            // Update overall booking status based on all vendor confirmations
            const allAccepted = booking.vendorConfirmations.every(
                (vc) => vc.status === VendorConfirmationStatus.ACCEPTED
            );
            const anyRejected = booking.vendorConfirmations.some(
                (vc) => vc.status === VendorConfirmationStatus.REJECTED
            );

            if (allAccepted) {
                booking.status = BookingStatus.CONFIRMED;
            } else if (anyRejected) {
                booking.status = BookingStatus.CANCELLED;
            } else {
                booking.status = BookingStatus.PARTIAL_CONFIRMED;
            }

            await booking.save();

            return res.status(200).json({
                success: true,
                message: 'Booking status updated',
                data: booking,
            });
        } catch (error) {
            console.error('Update booking status error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to update booking status',
            });
        }
    }

    /**
     * Cancel booking (customer)
     * DELETE /api/bookings/:id
     */
    static async cancelBooking(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const { reason } = req.body;

            const booking = await Booking.findById(id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    error: 'Booking not found',
                });
            }

            // Verify ownership
            if (booking.userId.toString() !== userId) {
                return res.status(403).json({
                    success: false,
                    error: 'Not authorized to cancel this booking',
                });
            }

            // Can only cancel if not completed
            if (booking.status === BookingStatus.COMPLETED) {
                return res.status(400).json({
                    success: false,
                    error: 'Cannot cancel completed booking',
                });
            }

            // Update booking status
            booking.status = BookingStatus.CANCELLED;
            booking.cancellationReason = reason;
            booking.cancelledAt = new Date();
            await booking.save();

            // Release availability - mark slots as available again
            for (const item of booking.items) {
                const availability = await Availability.findOne({
                    serviceId: item.serviceId,
                    date: booking.eventDate,
                });

                if (availability && item.selectedSlots && item.selectedSlots.length > 0) {
                    availability.slots.forEach((slot) => {
                        if (item.selectedSlots.includes(`${slot.startTime}-${slot.endTime}`)) {
                            slot.status = SlotStatus.AVAILABLE;
                        }
                    });
                    await availability.save();
                }
            }

            return res.status(200).json({
                success: true,
                message: 'Booking cancelled successfully',
                data: booking,
            });
        } catch (error) {
            console.error('Cancel booking error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to cancel booking',
            });
        }
    }
}
