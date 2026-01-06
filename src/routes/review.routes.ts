import express from 'express';
import {
    createReview,
    getVendorReviews,
    getServiceReviews,
    getMyReviews,
    updateReview,
    deleteReview,
    addVendorResponse,
    voteHelpful,
    flagReview,
    getReviewStats,
} from '../controllers/Review.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '../models/User.model';

const router = express.Router();

// Public routes

/**
 * @route   GET /api/reviews/vendor/:vendorId
 * @desc    Get all reviews for a vendor
 * @access  Public
 */
router.get('/vendor/:vendorId', getVendorReviews);

/**
 * @route   GET /api/reviews/service/:serviceId
 * @desc    Get all reviews for a service
 * @access  Public
 */
router.get('/service/:serviceId', getServiceReviews);

/**
 * @route   GET /api/reviews/stats/:vendorId
 * @desc    Get review statistics for a vendor
 * @access  Public
 */
router.get('/stats/:vendorId', getReviewStats);

// Protected routes (Customer)

/**
 * @route   POST /api/reviews
 * @desc    Create a new review
 * @access  Private (Customer)
 */
router.post('/', authenticate, authorize(UserRole.CUSTOMER), createReview);

/**
 * @route   GET /api/reviews/my-reviews
 * @desc    Get user's own reviews
 * @access  Private (Customer)
 */
router.get('/my-reviews', authenticate, authorize(UserRole.CUSTOMER), getMyReviews);

/**
 * @route   PUT /api/reviews/:id
 * @desc    Update a review
 * @access  Private (Customer - owner only)
 */
router.put('/:id', authenticate, authorize(UserRole.CUSTOMER), updateReview);

/**
 * @route   DELETE /api/reviews/:id
 * @desc    Delete a review
 * @access  Private (Customer - owner only)
 */
router.delete('/:id', authenticate, authorize(UserRole.CUSTOMER), deleteReview);

/**
 * @route   POST /api/reviews/:id/helpful
 * @desc    Vote review as helpful
 * @access  Private
 */
router.post('/:id/helpful', authenticate, voteHelpful);

/**
 * @route   POST /api/reviews/:id/flag
 * @desc    Flag review for moderation
 * @access  Private
 */
router.post('/:id/flag', authenticate, flagReview);

// Protected routes (Vendor)

/**
 * @route   POST /api/reviews/:id/response
 * @desc    Add vendor response to review
 * @access  Private (Vendor only)
 */
router.post('/:id/response', authenticate, authorize(UserRole.VENDOR), addVendorResponse);

export default router;
