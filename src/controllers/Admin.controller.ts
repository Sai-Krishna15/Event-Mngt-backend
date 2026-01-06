import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { adminService } from '../services/admin.service';
import { analyticsService } from '../services/analytics.service';
import { AdminLog } from '../models/AdminLog.model';
import { UserRole } from '../models/User.model';
import { BookingStatus } from '../models/Booking.model';

/**
 * Admin Controller
 * Handles all admin-related API endpoints
 */

// ==================== ANALYTICS ENDPOINTS ====================

/**
 * @route   GET /api/admin/analytics/dashboard
 * @desc    Get dashboard overview statistics
 * @access  Private (Admin - ANALYST+)
 */
export const getDashboardStats = async (req: AuthRequest, res: Response) => {
    try {
        const stats = await analyticsService.getDashboardStats();

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard statistics',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/analytics/revenue
 * @desc    Get revenue analytics
 * @access  Private (Admin - ANALYST+)
 */
export const getRevenueAnalytics = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate } = req.query;

        const start = startDate ? new Date(startDate as string) : undefined;
        const end = endDate ? new Date(endDate as string) : undefined;

        const analytics = await analyticsService.getRevenueAnalytics(start, end);

        res.status(200).json({
            success: true,
            data: analytics,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching revenue analytics',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/analytics/users
 * @desc    Get user growth metrics
 * @access  Private (Admin - ANALYST+)
 */
export const getUserGrowthMetrics = async (req: AuthRequest, res: Response) => {
    try {
        const { period = 'month' } = req.query;

        const metrics = await analyticsService.getUserGrowthMetrics(
            period as 'week' | 'month' | 'year'
        );

        res.status(200).json({
            success: true,
            data: metrics,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching user growth metrics',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/analytics/bookings
 * @desc    Get booking statistics
 * @access  Private (Admin - ANALYST+)
 */
export const getBookingStatistics = async (req: AuthRequest, res: Response) => {
    try {
        const { period = 'month' } = req.query;

        const stats = await analyticsService.getBookingStatistics(
            period as 'week' | 'month' | 'year'
        );

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching booking statistics',
            error: error.message,
        });
    }
};

// ==================== USER MANAGEMENT ====================

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with filters
 * @access  Private (Admin - MODERATOR+)
 */
export const getUsers = async (req: AuthRequest, res: Response) => {
    try {
        const { role, isActive, verified, page, limit } = req.query;

        const filters: any = {};
        if (role) filters.role = role as UserRole;
        if (isActive !== undefined) filters.isActive = isActive === 'true';
        if (verified !== undefined) filters.verified = verified === 'true';
        if (page) filters.page = parseInt(page as string);
        if (limit) filters.limit = parseInt(limit as string);

        const result = await adminService.getUsers(filters);

        res.status(200).json({
            success: true,
            data: result.users,
            pagination: result.pagination,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching users',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user details
 * @access  Private (Admin - MODERATOR+)
 */
export const getUserDetails = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const userDetails = await adminService.getUserDetails(id);

        res.status(200).json({
            success: true,
            data: userDetails,
        });
    } catch (error: any) {
        res.status(error.message === 'User not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/users/:id/ban
 * @desc    Ban a user
 * @access  Private (Admin - MODERATOR+)
 */
export const banUser = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Reason is required for banning a user',
            });
        }

        const result = await adminService.banUser(id, reason);

        res.status(200).json({
            success: true,
            message: 'User banned successfully',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message.includes('not found') ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/users/:id/unban
 * @desc    Unban a user
 * @access  Private (Admin - MODERATOR+)
 */
export const unbanUser = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const user = await adminService.unbanUser(id);

        res.status(200).json({
            success: true,
            message: 'User unbanned successfully',
            data: user,
        });
    } catch (error: any) {
        res.status(error.message === 'User not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete a user permanently
 * @access  Private (Admin - SUPER_ADMIN)
 */
export const deleteUser = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const result = await adminService.deleteUser(id);

        res.status(200).json({
            success: true,
            message: 'User deleted permanently',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message.includes('not found') ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================== VENDOR MANAGEMENT ====================

/**
 * @route   GET /api/admin/vendors
 * @desc    Get all vendors with filters
 * @access  Private (Admin - MODERATOR+)
 */
export const getVendors = async (req: AuthRequest, res: Response) => {
    try {
        const { kycStatus, kycVerified, city, page, limit } = req.query;

        const filters: any = {};
        if (kycStatus) filters.kycStatus = kycStatus as string;
        if (kycVerified !== undefined) filters.kycVerified = kycVerified === 'true';
        if (city) filters.city = city as string;
        if (page) filters.page = parseInt(page as string);
        if (limit) filters.limit = parseInt(limit as string);

        const result = await adminService.getVendors(filters);

        res.status(200).json({
            success: true,
            data: result.vendors,
            pagination: result.pagination,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching vendors',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/vendors/:id
 * @desc    Get vendor details
 * @access  Private (Admin - MODERATOR+)
 */
export const getVendorDetails = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const vendorDetails = await adminService.getVendorDetails(id);

        res.status(200).json({
            success: true,
            data: vendorDetails,
        });
    } catch (error: any) {
        res.status(error.message === 'Vendor not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/vendors/:id/kyc/approve
 * @desc    Approve vendor KYC
 * @access  Private (Admin - MODERATOR+)
 */
export const approveVendorKYC = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const vendor = await adminService.approveVendorKYC(id);

        res.status(200).json({
            success: true,
            message: 'Vendor KYC approved successfully',
            data: vendor,
        });
    } catch (error: any) {
        res.status(error.message === 'Vendor not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/vendors/:id/kyc/reject
 * @desc    Reject vendor KYC
 * @access  Private (Admin - MODERATOR+)
 */
export const rejectVendorKYC = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Reason is required for rejecting KYC',
            });
        }

        const result = await adminService.rejectVendorKYC(id, reason);

        res.status(200).json({
            success: true,
            message: 'Vendor KYC rejected',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message === 'Vendor not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/vendors/:id/suspend
 * @desc    Suspend vendor account
 * @access  Private (Admin - MODERATOR+)
 */
export const suspendVendor = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Reason is required for suspending vendor',
            });
        }

        const result = await adminService.suspendVendor(id, reason);

        res.status(200).json({
            success: true,
            message: 'Vendor suspended successfully',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message === 'Vendor not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/vendors/:id/activate
 * @desc    Activate suspended vendor
 * @access  Private (Admin - MODERATOR+)
 */
export const activateVendor = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const result = await adminService.activateVendor(id);

        res.status(200).json({
            success: true,
            message: 'Vendor activated successfully',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message === 'Vendor not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================== REVIEW MODERATION ====================

/**
 * @route   GET /api/admin/reviews/flagged
 * @desc    Get flagged reviews
 * @access  Private (Admin - MODERATOR+)
 */
export const getFlaggedReviews = async (req: AuthRequest, res: Response) => {
    try {
        const { page, limit } = req.query;

        const pageNum = page ? parseInt(page as string) : 1;
        const limitNum = limit ? parseInt(limit as string) : 20;

        const result = await adminService.getFlaggedReviews(pageNum, limitNum);

        res.status(200).json({
            success: true,
            data: result.reviews,
            pagination: result.pagination,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching flagged reviews',
            error: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/reviews/:id/approve
 * @desc    Approve a flagged review
 * @access  Private (Admin - MODERATOR+)
 */
export const approveReview = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const review = await adminService.approveReview(id);

        res.status(200).json({
            success: true,
            message: 'Review approved successfully',
            data: review,
        });
    } catch (error: any) {
        res.status(error.message === 'Review not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/reviews/:id/reject
 * @desc    Reject a review
 * @access  Private (Admin - MODERATOR+)
 */
export const rejectReview = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Reason is required for rejecting review',
            });
        }

        const result = await adminService.rejectReview(id, reason);

        res.status(200).json({
            success: true,
            message: 'Review rejected',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message === 'Review not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   DELETE /api/admin/reviews/:id
 * @desc    Delete a review permanently
 * @access  Private (Admin - MODERATOR+)
 */
export const deleteReview = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const result = await adminService.deleteReview(id);

        res.status(200).json({
            success: true,
            message: 'Review deleted permanently',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message === 'Review not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================== BOOKING MANAGEMENT ====================

/**
 * @route   GET /api/admin/bookings
 * @desc    Get all bookings with filters
 * @access  Private (Admin - MODERATOR+)
 */
export const getBookings = async (req: AuthRequest, res: Response) => {
    try {
        const { status, startDate, endDate, page, limit } = req.query;

        const filters: any = {};
        if (status) filters.status = status as BookingStatus;
        if (startDate) filters.startDate = new Date(startDate as string);
        if (endDate) filters.endDate = new Date(endDate as string);
        if (page) filters.page = parseInt(page as string);
        if (limit) filters.limit = parseInt(limit as string);

        const result = await adminService.getBookings(filters);

        res.status(200).json({
            success: true,
            data: result.bookings,
            pagination: result.pagination,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/bookings/:id
 * @desc    Get booking details
 * @access  Private (Admin - MODERATOR+)
 */
export const getBookingDetails = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const booking = await adminService.getBookingDetails(id);

        res.status(200).json({
            success: true,
            data: booking,
        });
    } catch (error: any) {
        res.status(error.message === 'Booking not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/bookings/:id/cancel
 * @desc    Cancel a booking (admin-initiated)
 * @access  Private (Admin - MODERATOR+)
 */
export const cancelBooking = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Reason is required for cancelling booking',
            });
        }

        const result = await adminService.cancelBooking(id, reason);

        res.status(200).json({
            success: true,
            message: 'Booking cancelled successfully',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message.includes('not found') ? 404 : 400).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================== SUBSCRIPTION MANAGEMENT ====================

/**
 * @route   GET /api/admin/subscriptions
 * @desc    Get all subscriptions with filters
 * @access  Private (Admin - SUPER_ADMIN)
 */
export const getSubscriptions = async (req: AuthRequest, res: Response) => {
    try {
        const { tier, status, page, limit } = req.query;

        const filters: any = {};
        if (tier) filters.tier = tier as string;
        if (status) filters.status = status as string;
        if (page) filters.page = parseInt(page as string);
        if (limit) filters.limit = parseInt(limit as string);

        const result = await adminService.getSubscriptions(filters);

        res.status(200).json({
            success: true,
            data: result.subscriptions,
            pagination: result.pagination,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscriptions',
            error: error.message,
        });
    }
};

/**
 * @route   PUT /api/admin/subscriptions/:id/modify
 * @desc    Modify vendor subscription
 * @access  Private (Admin - SUPER_ADMIN)
 */
export const modifySubscription = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { newTier, reason } = req.body;

        if (!newTier || !reason) {
            return res.status(400).json({
                success: false,
                message: 'New tier and reason are required',
            });
        }

        const validTiers = ['basic', 'pro', 'ultra_pro'];
        if (!validTiers.includes(newTier)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid tier. Must be one of: basic, pro, ultra_pro',
            });
        }

        const result = await adminService.modifySubscription(id, newTier, reason);

        res.status(200).json({
            success: true,
            message: 'Subscription modified successfully',
            data: result,
        });
    } catch (error: any) {
        res.status(error.message === 'Subscription not found' ? 404 : 500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================== AUDIT LOGS ====================

/**
 * @route   GET /api/admin/logs
 * @desc    Get audit logs with filters
 * @access  Private (Admin - SUPER_ADMIN)
 */
export const getAuditLogs = async (req: AuthRequest, res: Response) => {
    try {
        const { action, adminId, targetType, startDate, endDate, page = '1', limit = '50' } = req.query;

        const query: any = {};
        if (action) query.action = action;
        if (adminId) query.adminId = adminId;
        if (targetType) query.targetType = targetType;
        if (startDate || endDate) {
            query.timestamp = {};
            if (startDate) query.timestamp.$gte = new Date(startDate as string);
            if (endDate) query.timestamp.$lte = new Date(endDate as string);
        }

        const pageNum = parseInt(page as string);
        const limitNum = parseInt(limit as string);
        const skip = (pageNum - 1) * limitNum;

        const [logs, total] = await Promise.all([
            AdminLog.find(query)
                .populate('adminId', 'name phone email adminPermission')
                .sort({ timestamp: -1 })
                .skip(skip)
                .limit(limitNum),
            AdminLog.countDocuments(query),
        ]);

        res.status(200).json({
            success: true,
            data: logs,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                pages: Math.ceil(total / limitNum),
            },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching audit logs',
            error: error.message,
        });
    }
};

/**
 * @route   GET /api/admin/logs/:adminId
 * @desc    Get audit logs for specific admin
 * @access  Private (Admin - SUPER_ADMIN)
 */
export const getAdminLogs = async (req: AuthRequest, res: Response) => {
    try {
        const { adminId } = req.params;
        const { page = '1', limit = '50' } = req.query;

        const pageNum = parseInt(page as string);
        const limitNum = parseInt(limit as string);
        const skip = (pageNum - 1) * limitNum;

        const [logs, total] = await Promise.all([
            AdminLog.find({ adminId })
                .populate('adminId', 'name phone email adminPermission')
                .sort({ timestamp: -1 })
                .skip(skip)
                .limit(limitNum),
            AdminLog.countDocuments({ adminId }),
        ]);

        res.status(200).json({
            success: true,
            data: logs,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                pages: Math.ceil(total / limitNum),
            },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Error fetching admin logs',
            error: error.message,
        });
    }
};
