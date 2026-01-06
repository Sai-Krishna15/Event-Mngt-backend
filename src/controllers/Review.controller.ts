import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Review, ModerationStatus } from '../models/Review.model';
import { Booking, BookingStatus } from '../models/Booking.model';
import { ratingService } from '../services/rating.service';
import mongoose from 'mongoose';

/**
 * Create a new review
 */
export const createReview = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const {
            bookingId,
            serviceId,
            overallRating,
            ratings,
            title,
            comment,
            photos,
        } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        // Validate booking
        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found',
            });
        }

        // Verify booking belongs to user
        if (booking.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to review this booking',
            });
        }

        // Check if booking is completed
        if (booking.status !== BookingStatus.COMPLETED) {
            return res.status(400).json({
                success: false,
                message: 'Can only review completed bookings',
            });
        }

        // Check if already reviewed
        const existingReview = await Review.findOne({ userId, bookingId });

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'You have already reviewed this booking',
            });
        }

        // Get vendor ID from booking
        const vendorId = booking.items[0]?.vendorId;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor information not found',
            });
        }

        // Create review
        const review = await Review.create({
            bookingId,
            userId,
            vendorId,
            serviceId,
            overallRating,
            ratings,
            title,
            comment,
            photos: photos || [],
            isVerified: true,
            moderationStatus: ModerationStatus.APPROVED,
        });

        // Update vendor and service ratings
        await ratingService.updateVendorRating(vendorId);
        if (serviceId) {
            await ratingService.updateServiceRating(new mongoose.Types.ObjectId(serviceId));
        }

        // Populate review
        const populatedReview = await Review.findById(review._id)
            .populate('userId', 'name phone')
            .populate('vendorId', 'businessName');

        res.status(201).json({
            success: true,
            message: 'Review created successfully',
            data: populatedReview,
        });
    } catch (error: any) {
        console.error('Create review error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create review',
            error: error.message,
        });
    }
};

/**
 * Get reviews for a vendor
 */
export const getVendorReviews = async (req: AuthRequest, res: Response) => {
    try {
        const { vendorId } = req.params;
        const { page = 1, limit = 10, rating, sortBy = 'recent' } = req.query;

        const query: any = {
            vendorId,
            moderationStatus: ModerationStatus.APPROVED,
        };

        if (rating) {
            query.overallRating = Number(rating);
        }

        let sort: any = { createdAt: -1 }; // Default: most recent

        if (sortBy === 'highest') {
            sort = { overallRating: -1, createdAt: -1 };
        } else if (sortBy === 'lowest') {
            sort = { overallRating: 1, createdAt: -1 };
        } else if (sortBy === 'helpful') {
            sort = { helpfulVotes: -1, createdAt: -1 };
        }

        const reviews = await Review.find(query)
            .sort(sort)
            .limit(Number(limit))
            .skip((Number(page) - 1) * Number(limit))
            .populate('userId', 'name')
            .populate('serviceId', 'name category');

        const total = await Review.countDocuments(query);

        // Get rating statistics
        const stats = await ratingService.getDetailedRatings(new mongoose.Types.ObjectId(vendorId));

        res.status(200).json({
            success: true,
            data: {
                reviews,
                stats,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
                    total,
                    pages: Math.ceil(total / Number(limit)),
                },
            },
        });
    } catch (error: any) {
        console.error('Get vendor reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get vendor reviews',
            error: error.message,
        });
    }
};

/**
 * Get reviews for a service
 */
export const getServiceReviews = async (req: AuthRequest, res: Response) => {
    try {
        const { serviceId } = req.params;
        const { page = 1, limit = 10 } = req.query;

        const reviews = await Review.find({
            serviceId,
            moderationStatus: ModerationStatus.APPROVED,
        })
            .sort({ createdAt: -1 })
            .limit(Number(limit))
            .skip((Number(page) - 1) * Number(limit))
            .populate('userId', 'name');

        const total = await Review.countDocuments({ serviceId });

        res.status(200).json({
            success: true,
            data: {
                reviews,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
                    total,
                    pages: Math.ceil(total / Number(limit)),
                },
            },
        });
    } catch (error: any) {
        console.error('Get service reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get service reviews',
            error: error.message,
        });
    }
};

/**
 * Get user's own reviews
 */
export const getMyReviews = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        const reviews = await Review.find({ userId })
            .sort({ createdAt: -1 })
            .populate('vendorId', 'businessName')
            .populate('serviceId', 'name category');

        res.status(200).json({
            success: true,
            data: reviews,
        });
    } catch (error: any) {
        console.error('Get my reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get your reviews',
            error: error.message,
        });
    }
};

/**
 * Update a review
 */
export const updateReview = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { id } = req.params;
        const { overallRating, ratings, title, comment, photos } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        const review: any = await Review.findById(id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found',
            });
        }

        // Verify ownership
        if (review.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to update this review',
            });
        }

        // Check if can edit (within 7 days)
        if (!review.canEdit()) {
            return res.status(400).json({
                success: false,
                message: 'Review can only be edited within 7 days of creation',
            });
        }

        // Update review
        review.overallRating = overallRating || review.overallRating;
        review.ratings = ratings || review.ratings;
        review.title = title || review.title;
        review.comment = comment || review.comment;
        review.photos = photos !== undefined ? photos : review.photos;
        review.isEdited = true;
        review.editedAt = new Date();

        await review.save();

        // Update ratings
        await ratingService.updateVendorRating(review.vendorId);
        if (review.serviceId) {
            await ratingService.updateServiceRating(review.serviceId);
        }

        res.status(200).json({
            success: true,
            message: 'Review updated successfully',
            data: review,
        });
    } catch (error: any) {
        console.error('Update review error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update review',
            error: error.message,
        });
    }
};

/**
 * Delete a review
 */
export const deleteReview = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { id } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        const review = await Review.findById(id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found',
            });
        }

        // Verify ownership
        if (review.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to delete this review',
            });
        }

        const vendorId = review.vendorId;
        const serviceId = review.serviceId;

        await Review.findByIdAndDelete(id);

        // Update ratings
        await ratingService.updateVendorRating(vendorId);
        if (serviceId) {
            await ratingService.updateServiceRating(serviceId);
        }

        res.status(200).json({
            success: true,
            message: 'Review deleted successfully',
        });
    } catch (error: any) {
        console.error('Delete review error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete review',
            error: error.message,
        });
    }
};

/**
 * Add vendor response to review
 */
export const addVendorResponse = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const userId = req.user?._id;
        const { id } = req.params;
        const { comment } = req.body;

        if (!vendorId || !userId) {
            return res.status(401).json({
                success: false,
                message: 'Vendor not authenticated',
            });
        }

        if (!comment) {
            return res.status(400).json({
                success: false,
                message: 'Response comment is required',
            });
        }

        const review: any = await Review.findById(id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found',
            });
        }

        // Verify review is for this vendor
        if (review.vendorId.toString() !== vendorId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to respond to this review',
            });
        }

        // Check if already responded
        if (review.hasVendorResponse()) {
            return res.status(400).json({
                success: false,
                message: 'You have already responded to this review',
            });
        }

        // Add response
        review.vendorResponse = {
            comment,
            respondedAt: new Date(),
            respondedBy: userId,
        };

        await review.save();

        res.status(200).json({
            success: true,
            message: 'Response added successfully',
            data: review,
        });
    } catch (error: any) {
        console.error('Add vendor response error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add response',
            error: error.message,
        });
    }
};

/**
 * Vote review as helpful
 */
export const voteHelpful = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { id } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        const review = await Review.findById(id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found',
            });
        }

        // Check if already voted
        const hasVoted = review.helpfulVoters.some(
            (voterId) => voterId.toString() === userId.toString()
        );

        if (hasVoted) {
            // Remove vote
            review.helpfulVoters = review.helpfulVoters.filter(
                (voterId) => voterId.toString() !== userId.toString()
            );
            review.helpfulVotes = Math.max(0, review.helpfulVotes - 1);
        } else {
            // Add vote
            review.helpfulVoters.push(userId);
            review.helpfulVotes += 1;
        }

        await review.save();

        res.status(200).json({
            success: true,
            message: hasVoted ? 'Vote removed' : 'Voted as helpful',
            data: {
                helpfulVotes: review.helpfulVotes,
                hasVoted: !hasVoted,
            },
        });
    } catch (error: any) {
        console.error('Vote helpful error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to vote',
            error: error.message,
        });
    }
};

/**
 * Flag review for moderation
 */
export const flagReview = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { id } = req.params;
        const { reason } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Flag reason is required',
            });
        }

        const review = await Review.findById(id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found',
            });
        }

        review.flagged = true;
        review.flagReason = reason;
        review.moderationStatus = ModerationStatus.PENDING;

        await review.save();

        res.status(200).json({
            success: true,
            message: 'Review flagged for moderation',
        });
    } catch (error: any) {
        console.error('Flag review error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to flag review',
            error: error.message,
        });
    }
};

/**
 * Get review statistics for a vendor
 */
export const getReviewStats = async (req: AuthRequest, res: Response) => {
    try {
        const { vendorId } = req.params;

        const stats = await ratingService.getDetailedRatings(new mongoose.Types.ObjectId(vendorId));
        const trend = await ratingService.getRatingTrend(new mongoose.Types.ObjectId(vendorId));

        res.status(200).json({
            success: true,
            data: {
                ...stats,
                trend,
            },
        });
    } catch (error: any) {
        console.error('Get review stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get review statistics',
            error: error.message,
        });
    }
};
