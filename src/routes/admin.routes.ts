import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/auth.middleware';
import { checkAdminPermission, auditLog } from '../middleware/admin.middleware';
import { UserRole, AdminPermission } from '../models/User.model';
import { AdminAction } from '../models/AdminLog.model';
import * as adminController from '../controllers/Admin.controller';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(authorize(UserRole.ADMIN));

// ==================== ANALYTICS ENDPOINTS ====================
// Accessible by: ANALYST, MODERATOR, SUPER_ADMIN

/**
 * @route   GET /api/admin/analytics/dashboard
 * @desc    Get dashboard overview statistics
 * @access  Private (Admin - ANALYST+)
 */
router.get(
    '/analytics/dashboard',
    checkAdminPermission(AdminPermission.ANALYST),
    adminController.getDashboardStats
);

/**
 * @route   GET /api/admin/analytics/revenue
 * @desc    Get revenue analytics
 * @access  Private (Admin - ANALYST+)
 */
router.get(
    '/analytics/revenue',
    checkAdminPermission(AdminPermission.ANALYST),
    adminController.getRevenueAnalytics
);

/**
 * @route   GET /api/admin/analytics/users
 * @desc    Get user growth metrics
 * @access  Private (Admin - ANALYST+)
 */
router.get(
    '/analytics/users',
    checkAdminPermission(AdminPermission.ANALYST),
    adminController.getUserGrowthMetrics
);

/**
 * @route   GET /api/admin/analytics/bookings
 * @desc    Get booking statistics
 * @access  Private (Admin - ANALYST+)
 */
router.get(
    '/analytics/bookings',
    checkAdminPermission(AdminPermission.ANALYST),
    adminController.getBookingStatistics
);

// ==================== USER MANAGEMENT ====================
// Accessible by: MODERATOR, SUPER_ADMIN

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with filters
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/users',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getUsers
);

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user details
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/users/:id',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getUserDetails
);

/**
 * @route   PUT /api/admin/users/:id/ban
 * @desc    Ban a user
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/users/:id/ban',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.USER_BAN),
    adminController.banUser
);

/**
 * @route   PUT /api/admin/users/:id/unban
 * @desc    Unban a user
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/users/:id/unban',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.USER_UNBAN),
    adminController.unbanUser
);

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete a user permanently
 * @access  Private (Admin - SUPER_ADMIN)
 */
router.delete(
    '/users/:id',
    checkAdminPermission(AdminPermission.SUPER_ADMIN),
    auditLog(AdminAction.USER_DELETE),
    adminController.deleteUser
);

// ==================== VENDOR MANAGEMENT ====================
// Accessible by: MODERATOR, SUPER_ADMIN

/**
 * @route   GET /api/admin/vendors
 * @desc    Get all vendors with filters
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/vendors',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getVendors
);

/**
 * @route   GET /api/admin/vendors/:id
 * @desc    Get vendor details
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/vendors/:id',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getVendorDetails
);

/**
 * @route   PUT /api/admin/vendors/:id/kyc/approve
 * @desc    Approve vendor KYC
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/vendors/:id/kyc/approve',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.VENDOR_KYC_APPROVE),
    adminController.approveVendorKYC
);

/**
 * @route   PUT /api/admin/vendors/:id/kyc/reject
 * @desc    Reject vendor KYC
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/vendors/:id/kyc/reject',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.VENDOR_KYC_REJECT),
    adminController.rejectVendorKYC
);

/**
 * @route   PUT /api/admin/vendors/:id/suspend
 * @desc    Suspend vendor account
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/vendors/:id/suspend',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.VENDOR_SUSPEND),
    adminController.suspendVendor
);

/**
 * @route   PUT /api/admin/vendors/:id/activate
 * @desc    Activate suspended vendor
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/vendors/:id/activate',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.VENDOR_ACTIVATE),
    adminController.activateVendor
);

// ==================== REVIEW MODERATION ====================
// Accessible by: MODERATOR, SUPER_ADMIN

/**
 * @route   GET /api/admin/reviews/flagged
 * @desc    Get flagged reviews
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/reviews/flagged',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getFlaggedReviews
);

/**
 * @route   PUT /api/admin/reviews/:id/approve
 * @desc    Approve a flagged review
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/reviews/:id/approve',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.REVIEW_APPROVE),
    adminController.approveReview
);

/**
 * @route   PUT /api/admin/reviews/:id/reject
 * @desc    Reject a review
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/reviews/:id/reject',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.REVIEW_REJECT),
    adminController.rejectReview
);

/**
 * @route   DELETE /api/admin/reviews/:id
 * @desc    Delete a review permanently
 * @access  Private (Admin - MODERATOR+)
 */
router.delete(
    '/reviews/:id',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.REVIEW_DELETE),
    adminController.deleteReview
);

// ==================== BOOKING MANAGEMENT ====================
// Accessible by: MODERATOR, SUPER_ADMIN

/**
 * @route   GET /api/admin/bookings
 * @desc    Get all bookings with filters
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/bookings',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getBookings
);

/**
 * @route   GET /api/admin/bookings/:id
 * @desc    Get booking details
 * @access  Private (Admin - MODERATOR+)
 */
router.get(
    '/bookings/:id',
    checkAdminPermission(AdminPermission.MODERATOR),
    adminController.getBookingDetails
);

/**
 * @route   PUT /api/admin/bookings/:id/cancel
 * @desc    Cancel a booking (admin-initiated)
 * @access  Private (Admin - MODERATOR+)
 */
router.put(
    '/bookings/:id/cancel',
    checkAdminPermission(AdminPermission.MODERATOR),
    auditLog(AdminAction.BOOKING_CANCEL),
    adminController.cancelBooking
);

// ==================== SUBSCRIPTION MANAGEMENT ====================
// Accessible by: SUPER_ADMIN only

/**
 * @route   GET /api/admin/subscriptions
 * @desc    Get all subscriptions with filters
 * @access  Private (Admin - SUPER_ADMIN)
 */
router.get(
    '/subscriptions',
    checkAdminPermission(AdminPermission.SUPER_ADMIN),
    adminController.getSubscriptions
);

/**
 * @route   PUT /api/admin/subscriptions/:id/modify
 * @desc    Modify vendor subscription
 * @access  Private (Admin - SUPER_ADMIN)
 */
router.put(
    '/subscriptions/:id/modify',
    checkAdminPermission(AdminPermission.SUPER_ADMIN),
    auditLog(AdminAction.SUBSCRIPTION_MODIFY),
    adminController.modifySubscription
);

// ==================== AUDIT LOGS ====================
// Accessible by: SUPER_ADMIN only

/**
 * @route   GET /api/admin/logs
 * @desc    Get audit logs with filters
 * @access  Private (Admin - SUPER_ADMIN)
 */
router.get(
    '/logs',
    checkAdminPermission(AdminPermission.SUPER_ADMIN),
    adminController.getAuditLogs
);

/**
 * @route   GET /api/admin/logs/:adminId
 * @desc    Get audit logs for specific admin
 * @access  Private (Admin - SUPER_ADMIN)
 */
router.get(
    '/logs/:adminId',
    checkAdminPermission(AdminPermission.SUPER_ADMIN),
    adminController.getAdminLogs
);

export default router;
