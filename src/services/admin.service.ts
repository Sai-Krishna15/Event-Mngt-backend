import { User, UserRole } from '../models/User.model';
import { VendorProfile, KYCStatus } from '../models/VendorProfile.model';
import { Review } from '../models/Review.model';
import { Booking, BookingStatus } from '../models/Booking.model';
import { Subscription } from '../models/Subscription.model';
import mongoose from 'mongoose';

/**
 * Admin Service
 * Centralized business logic for admin operations
 */
class AdminService {
    // ==================== USER MANAGEMENT ====================

    /**
     * Ban a user account
     */
    async banUser(userId: string, reason: string) {
        const user = await User.findById(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.role === UserRole.ADMIN) {
            throw new Error('Cannot ban admin users');
        }

        user.isActive = false;
        await user.save();

        return {
            user,
            reason,
            bannedAt: new Date(),
        };
    }

    /**
     * Unban a user account
     */
    async unbanUser(userId: string) {
        const user = await User.findById(userId);

        if (!user) {
            throw new Error('User not found');
        }

        user.isActive = true;
        await user.save();

        return user;
    }

    /**
     * Permanently delete a user account
     * SUPER_ADMIN only operation
     */
    async deleteUser(userId: string) {
        const user = await User.findById(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.role === UserRole.ADMIN) {
            throw new Error('Cannot delete admin users');
        }

        // If vendor, also delete vendor profile
        if (user.role === UserRole.VENDOR) {
            await VendorProfile.findOneAndDelete({ userId });
        }

        await User.findByIdAndDelete(userId);

        return {
            deletedUser: user,
            deletedAt: new Date(),
        };
    }

    /**
     * Get detailed user information
     */
    async getUserDetails(userId: string) {
        const user = await User.findById(userId).select('-__v');

        if (!user) {
            throw new Error('User not found');
        }

        let additionalData: any = {};

        // If vendor, get vendor profile
        if (user.role === UserRole.VENDOR) {
            const vendorProfile = await VendorProfile.findOne({ userId }).select('-__v');
            additionalData.vendorProfile = vendorProfile;

            if (vendorProfile) {
                // Get subscription info
                const subscription = await Subscription.findOne({ vendorId: vendorProfile._id });
                additionalData.subscription = subscription;
            }
        }

        // Get booking statistics
        const bookingStats = await Booking.aggregate([
            { $match: { customerId: new mongoose.Types.ObjectId(userId) } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalAmount: { $sum: '$totalAmount' },
                },
            },
        ]);

        additionalData.bookingStats = bookingStats;

        return {
            user,
            ...additionalData,
        };
    }

    /**
     * Get all users with filters
     */
    async getUsers(filters: {
        role?: UserRole;
        isActive?: boolean;
        verified?: boolean;
        page?: number;
        limit?: number;
    }) {
        const { role, isActive, verified, page = 1, limit = 20 } = filters;

        const query: any = {};
        if (role) query.role = role;
        if (isActive !== undefined) query.isActive = isActive;
        if (verified !== undefined) query.verified = verified;

        const skip = (page - 1) * limit;

        const [users, total] = await Promise.all([
            User.find(query).select('-__v').sort({ createdAt: -1 }).skip(skip).limit(limit),
            User.countDocuments(query),
        ]);

        return {
            users,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    // ==================== VENDOR MANAGEMENT ====================

    /**
     * Approve vendor KYC verification
     */
    async approveVendorKYC(vendorId: string) {
        const vendor = await VendorProfile.findById(vendorId);

        if (!vendor) {
            throw new Error('Vendor not found');
        }

        vendor.kycStatus = KYCStatus.APPROVED;
        await vendor.save();

        return vendor;
    }

    /**
     * Reject vendor KYC verification
     */
    async rejectVendorKYC(vendorId: string, reason: string) {
        const vendor = await VendorProfile.findById(vendorId);

        if (!vendor) {
            throw new Error('Vendor not found');
        }

        vendor.kycStatus = KYCStatus.REJECTED;
        await vendor.save();

        return {
            vendor,
            reason,
            rejectedAt: new Date(),
        };
    }

    /**
     * Suspend vendor account
     */
    async suspendVendor(vendorId: string, reason: string) {
        const vendor = await VendorProfile.findById(vendorId);

        if (!vendor) {
            throw new Error('Vendor not found');
        }

        // Update user account
        const user = await User.findById(vendor.userId);
        if (user) {
            user.isActive = false;
            await user.save();
        }

        return {
            vendor,
            user,
            reason,
            suspendedAt: new Date(),
        };
    }

    /**
     * Activate suspended vendor
     */
    async activateVendor(vendorId: string) {
        const vendor = await VendorProfile.findById(vendorId);

        if (!vendor) {
            throw new Error('Vendor not found');
        }

        // Update user account
        const user = await User.findById(vendor.userId);
        if (user) {
            user.isActive = true;
            await user.save();
        }

        return {
            vendor,
            user,
        };
    }

    /**
     * Get all vendors with filters
     */
    async getVendors(filters: {
        kycStatus?: string;
        kycVerified?: boolean;
        city?: string;
        page?: number;
        limit?: number;
    }) {
        const { kycStatus, kycVerified, city, page = 1, limit = 20 } = filters;

        const query: any = {};
        if (kycStatus) query.kycStatus = kycStatus;
        if (kycVerified !== undefined) query.kycVerified = kycVerified;
        if (city) query['businessAddress.city'] = new RegExp(city, 'i');

        const skip = (page - 1) * limit;

        const [vendors, total] = await Promise.all([
            VendorProfile.find(query)
                .populate('userId', 'name phone email isActive')
                .select('-__v')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            VendorProfile.countDocuments(query),
        ]);

        return {
            vendors,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Get vendor details
     */
    async getVendorDetails(vendorId: string) {
        const vendor = await VendorProfile.findById(vendorId)
            .populate('userId', 'name phone email isActive lastLogin')
            .select('-__v');

        if (!vendor) {
            throw new Error('Vendor not found');
        }

        // Get subscription
        const subscription = await Subscription.findOne({ vendorId });

        // Get booking statistics
        const bookingStats = await Booking.aggregate([
            { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalRevenue: { $sum: '$totalAmount' },
                },
            },
        ]);

        // Get review statistics
        const reviewStats = await Review.aggregate([
            { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: '$rating' },
                    totalReviews: { $sum: 1 },
                    flaggedReviews: {
                        $sum: { $cond: ['$isFlagged', 1, 0] },
                    },
                },
            },
        ]);

        return {
            vendor,
            subscription,
            bookingStats,
            reviewStats: reviewStats[0] || null,
        };
    }

    // ==================== REVIEW MODERATION ====================

    /**
     * Approve a flagged review
     */
    async approveReview(reviewId: string) {
        const review = await Review.findById(reviewId);

        if (!review) {
            throw new Error('Review not found');
        }

        review.flagged = false;
        await review.save();

        return review;
    }

    /**
     * Reject a review
     */
    async rejectReview(reviewId: string, reason: string) {
        const review = await Review.findById(reviewId);

        if (!review) {
            throw new Error('Review not found');
        }

        review.flagged = true;
        await review.save();

        return {
            review,
            reason,
            rejectedAt: new Date(),
        };
    }

    /**
     * Delete a review permanently
     */
    async deleteReview(reviewId: string) {
        const review = await Review.findById(reviewId);

        if (!review) {
            throw new Error('Review not found');
        }

        await Review.findByIdAndDelete(reviewId);

        return {
            deletedReview: review,
            deletedAt: new Date(),
        };
    }

    /**
     * Get flagged reviews
     */
    async getFlaggedReviews(page: number = 1, limit: number = 20) {
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            Review.find({ flagged: true })
                .populate('customerId', 'name phone')
                .populate('vendorId', 'businessName')
                .select('-__v')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Review.countDocuments({ flagged: true }),
        ]);

        return {
            reviews,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    // ==================== BOOKING MANAGEMENT ====================

    /**
     * Cancel a booking (admin-initiated)
     */
    async cancelBooking(bookingId: string, reason: string) {
        const booking = await Booking.findById(bookingId);

        if (!booking) {
            throw new Error('Booking not found');
        }

        if (booking.status === BookingStatus.CANCELLED) {
            throw new Error('Booking is already cancelled');
        }

        if (booking.status === BookingStatus.COMPLETED) {
            throw new Error('Cannot cancel completed booking');
        }

        booking.status = BookingStatus.CANCELLED;
        await booking.save();

        return {
            booking,
            reason,
            cancelledAt: new Date(),
        };
    }

    /**
     * Get booking details
     */
    async getBookingDetails(bookingId: string) {
        const booking = await Booking.findById(bookingId)
            .populate('customerId', 'name phone email')
            .populate('vendorId', 'businessName phone email')
            .select('-__v');

        if (!booking) {
            throw new Error('Booking not found');
        }

        return booking;
    }

    /**
     * Get all bookings with filters
     */
    async getBookings(filters: {
        status?: BookingStatus;
        startDate?: Date;
        endDate?: Date;
        page?: number;
        limit?: number;
    }) {
        const { status, startDate, endDate, page = 1, limit = 20 } = filters;

        const query: any = {};
        if (status) query.status = status;
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = startDate;
            if (endDate) query.createdAt.$lte = endDate;
        }

        const skip = (page - 1) * limit;

        const [bookings, total] = await Promise.all([
            Booking.find(query)
                .populate('customerId', 'name phone')
                .populate('vendorId', 'businessName')
                .select('-__v')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Booking.countDocuments(query),
        ]);

        return {
            bookings,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    // ==================== SUBSCRIPTION MANAGEMENT ====================

    /**
     * Modify vendor subscription
     */
    async modifySubscription(vendorId: string, newTier: string, reason: string) {
        const subscription = await Subscription.findOne({ vendorId });

        if (!subscription) {
            throw new Error('Subscription not found');
        }

        const oldTier = subscription.tier;
        subscription.tier = newTier as any;

        // Update features based on new tier
        const tierFeatures: any = {
            basic: {
                maxServices: 5,
                analytics: 'basic',
                support: 'standard',
                featuredListing: false,
                topPlacement: false,
                customBranding: false,
            },
            pro: {
                maxServices: 15,
                analytics: 'advanced',
                support: 'priority',
                featuredListing: true,
                topPlacement: false,
                customBranding: false,
            },
            ultra_pro: {
                maxServices: -1,
                analytics: 'premium',
                support: '24/7',
                featuredListing: true,
                topPlacement: true,
                customBranding: true,
            },
        };

        subscription.features = tierFeatures[newTier];
        await subscription.save();

        // Update vendor profile cache
        await VendorProfile.findByIdAndUpdate(vendorId, {
            subscriptionTier: newTier,
        });

        return {
            subscription,
            oldTier,
            newTier,
            reason,
            modifiedAt: new Date(),
        };
    }

    /**
     * Get subscription details
     */
    async getSubscriptionDetails(subscriptionId: string) {
        const subscription = await Subscription.findById(subscriptionId)
            .populate({
                path: 'vendorId',
                populate: {
                    path: 'userId',
                    select: 'name phone email',
                },
            })
            .select('-__v');

        if (!subscription) {
            throw new Error('Subscription not found');
        }

        return subscription;
    }

    /**
     * Get all subscriptions with filters
     */
    async getSubscriptions(filters: {
        tier?: string;
        status?: string;
        page?: number;
        limit?: number;
    }) {
        const { tier, status, page = 1, limit = 20 } = filters;

        const query: any = {};
        if (tier) query.tier = tier;
        if (status) query.status = status;

        const skip = (page - 1) * limit;

        const [subscriptions, total] = await Promise.all([
            Subscription.find(query)
                .populate({
                    path: 'vendorId',
                    select: 'businessName',
                    populate: {
                        path: 'userId',
                        select: 'name phone',
                    },
                })
                .select('-__v')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Subscription.countDocuments(query),
        ]);

        return {
            subscriptions,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }
}

export const adminService = new AdminService();
