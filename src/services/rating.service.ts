import { Review } from '../models/Review.model';
import { VendorProfile } from '../models/VendorProfile.model';
import { Service } from '../models/Service.model';
import mongoose from 'mongoose';

export interface RatingBreakdown {
    serviceQuality: number;
    communication: number;
    valueForMoney: number;
    professionalism: number;
}

export interface VendorRatingResult {
    averageRating: number;
    totalReviews: number;
    ratingBreakdown: RatingBreakdown;
    ratingDistribution: {
        5: number;
        4: number;
        3: number;
        2: number;
        1: number;
    };
}

class RatingService {
    /**
     * Calculate vendor's average rating from all reviews
     */
    async calculateVendorRating(vendorId: mongoose.Types.ObjectId): Promise<VendorRatingResult> {
        const reviews = await Review.find({
            vendorId,
            moderationStatus: 'approved',
        });

        if (reviews.length === 0) {
            return {
                averageRating: 0,
                totalReviews: 0,
                ratingBreakdown: {
                    serviceQuality: 0,
                    communication: 0,
                    valueForMoney: 0,
                    professionalism: 0,
                },
                ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
            };
        }

        // Calculate average overall rating
        const totalRating = reviews.reduce((sum, review) => sum + review.overallRating, 0);
        const averageRating = totalRating / reviews.length;

        // Calculate rating breakdown
        const ratingBreakdown: RatingBreakdown = {
            serviceQuality: 0,
            communication: 0,
            valueForMoney: 0,
            professionalism: 0,
        };

        reviews.forEach((review) => {
            ratingBreakdown.serviceQuality += review.ratings.serviceQuality;
            ratingBreakdown.communication += review.ratings.communication;
            ratingBreakdown.valueForMoney += review.ratings.valueForMoney;
            ratingBreakdown.professionalism += review.ratings.professionalism;
        });

        ratingBreakdown.serviceQuality /= reviews.length;
        ratingBreakdown.communication /= reviews.length;
        ratingBreakdown.valueForMoney /= reviews.length;
        ratingBreakdown.professionalism /= reviews.length;

        // Calculate rating distribution
        const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach((review) => {
            const roundedRating = Math.round(review.overallRating) as 1 | 2 | 3 | 4 | 5;
            ratingDistribution[roundedRating]++;
        });

        return {
            averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
            totalReviews: reviews.length,
            ratingBreakdown: {
                serviceQuality: Math.round(ratingBreakdown.serviceQuality * 10) / 10,
                communication: Math.round(ratingBreakdown.communication * 10) / 10,
                valueForMoney: Math.round(ratingBreakdown.valueForMoney * 10) / 10,
                professionalism: Math.round(ratingBreakdown.professionalism * 10) / 10,
            },
            ratingDistribution,
        };
    }

    /**
     * Calculate service's average rating
     */
    async calculateServiceRating(serviceId: mongoose.Types.ObjectId): Promise<{
        averageRating: number;
        totalReviews: number;
    }> {
        const reviews = await Review.find({
            serviceId,
            moderationStatus: 'approved',
        });

        if (reviews.length === 0) {
            return {
                averageRating: 0,
                totalReviews: 0,
            };
        }

        const totalRating = reviews.reduce((sum, review) => sum + review.overallRating, 0);
        const averageRating = totalRating / reviews.length;

        return {
            averageRating: Math.round(averageRating * 10) / 10,
            totalReviews: reviews.length,
        };
    }

    /**
     * Update vendor profile with calculated ratings
     */
    async updateVendorRating(vendorId: mongoose.Types.ObjectId): Promise<void> {
        const ratingResult = await this.calculateVendorRating(vendorId);

        await VendorProfile.findByIdAndUpdate(vendorId, {
            rating: ratingResult.averageRating,
            totalReviews: ratingResult.totalReviews,
            ratingBreakdown: ratingResult.ratingBreakdown,
        });
    }

    /**
     * Update service with calculated rating
     */
    async updateServiceRating(serviceId: mongoose.Types.ObjectId): Promise<void> {
        const ratingResult = await this.calculateServiceRating(serviceId);

        await Service.findByIdAndUpdate(serviceId, {
            averageRating: ratingResult.averageRating,
            totalReviews: ratingResult.totalReviews,
        });
    }

    /**
     * Get detailed rating statistics for a vendor
     */
    async getDetailedRatings(vendorId: mongoose.Types.ObjectId): Promise<VendorRatingResult> {
        return await this.calculateVendorRating(vendorId);
    }

    /**
     * Get rating trend over time (last 6 months)
     */
    async getRatingTrend(vendorId: mongoose.Types.ObjectId): Promise<Array<{
        month: string;
        averageRating: number;
        count: number;
    }>> {
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const reviews = await Review.find({
            vendorId,
            moderationStatus: 'approved',
            createdAt: { $gte: sixMonthsAgo },
        }).sort({ createdAt: 1 });

        // Group by month
        const monthlyData: { [key: string]: { total: number; count: number } } = {};

        reviews.forEach((review) => {
            const monthKey = `${review.createdAt.getFullYear()}-${String(review.createdAt.getMonth() + 1).padStart(2, '0')}`;

            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = { total: 0, count: 0 };
            }

            monthlyData[monthKey].total += review.overallRating;
            monthlyData[monthKey].count++;
        });

        // Convert to array
        return Object.entries(monthlyData).map(([month, data]) => ({
            month,
            averageRating: Math.round((data.total / data.count) * 10) / 10,
            count: data.count,
        }));
    }
}

export const ratingService = new RatingService();
