import { User, UserRole } from '../models/User.model';
import { VendorProfile } from '../models/VendorProfile.model';
import { Booking, BookingStatus } from '../models/Booking.model';
import { Payment, PaymentStatus } from '../models/Payment.model';
import { Subscription } from '../models/Subscription.model';
import { Review } from '../models/Review.model';

export interface DashboardStats {
    totalUsers: number;
    totalVendors: number;
    totalBookings: number;
    totalRevenue: number;
    activeSubscriptions: number;
    pendingKYC: number;
    flaggedReviews: number;
    todayBookings: number;
    todayRevenue: number;
}

export interface RevenueAnalytics {
    totalRevenue: number;
    subscriptionRevenue: number;
    bookingRevenue: number;
    monthlyTrend: Array<{
        month: string;
        revenue: number;
        bookings: number;
    }>;
    topVendors: Array<{
        vendorId: string;
        businessName: string;
        revenue: number;
    }>;
}

class AnalyticsService {
    /**
     * Get dashboard overview statistics
     */
    async getDashboardStats(): Promise<DashboardStats> {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [
            totalUsers,
            totalVendors,
            totalBookings,
            activeSubscriptions,
            pendingKYC,
            flaggedReviews,
            todayBookings,
            payments,
            todayPayments,
        ] = await Promise.all([
            User.countDocuments({ role: UserRole.CUSTOMER }),
            VendorProfile.countDocuments(),
            Booking.countDocuments(),
            Subscription.countDocuments({ status: 'active' }),
            VendorProfile.countDocuments({ kycStatus: 'pending' }),
            Review.countDocuments({ flagged: true }),
            Booking.countDocuments({ createdAt: { $gte: today } }),
            Payment.find({ status: PaymentStatus.SUCCESS }),
            Payment.find({ status: PaymentStatus.SUCCESS, createdAt: { $gte: today } }),
        ]);

        const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
        const todayRevenue = todayPayments.reduce((sum, p) => sum + p.amount, 0);

        return {
            totalUsers,
            totalVendors,
            totalBookings,
            totalRevenue,
            activeSubscriptions,
            pendingKYC,
            flaggedReviews,
            todayBookings,
            todayRevenue,
        };
    }

    /**
     * Get revenue analytics
     */
    async getRevenueAnalytics(startDate?: Date, endDate?: Date): Promise<RevenueAnalytics> {
        const query: any = { status: PaymentStatus.SUCCESS };

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = startDate;
            if (endDate) query.createdAt.$lte = endDate;
        }

        const payments = await Payment.find(query).populate('vendorId', 'businessName');

        // Calculate totals
        const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
        const subscriptionRevenue = payments
            .filter((p) => p.subscriptionId)
            .reduce((sum, p) => sum + p.amount, 0);
        const bookingRevenue = payments
            .filter((p) => p.bookingId)
            .reduce((sum, p) => sum + p.amount, 0);

        // Monthly trend (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const recentPayments = await Payment.find({
            status: PaymentStatus.SUCCESS,
            createdAt: { $gte: sixMonthsAgo },
        });

        const monthlyData: { [key: string]: { revenue: number; bookings: number } } = {};

        recentPayments.forEach((payment) => {
            const monthKey = `${payment.createdAt.getFullYear()}-${String(
                payment.createdAt.getMonth() + 1
            ).padStart(2, '0')}`;

            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = { revenue: 0, bookings: 0 };
            }

            monthlyData[monthKey].revenue += payment.amount;
            if (payment.bookingId) {
                monthlyData[monthKey].bookings++;
            }
        });

        const monthlyTrend = Object.entries(monthlyData).map(([month, data]) => ({
            month,
            revenue: data.revenue,
            bookings: data.bookings,
        }));

        // Top vendors by revenue
        const vendorRevenue: { [key: string]: { name: string; revenue: number } } = {};

        payments.forEach((payment: any) => {
            if (payment.vendorId) {
                const vendorId = payment.vendorId._id.toString();
                if (!vendorRevenue[vendorId]) {
                    vendorRevenue[vendorId] = {
                        name: payment.vendorId.businessName || 'Unknown',
                        revenue: 0,
                    };
                }
                vendorRevenue[vendorId].revenue += payment.amount;
            }
        });

        const topVendors = Object.entries(vendorRevenue)
            .map(([vendorId, data]) => ({
                vendorId,
                businessName: data.name,
                revenue: data.revenue,
            }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        return {
            totalRevenue,
            subscriptionRevenue,
            bookingRevenue,
            monthlyTrend,
            topVendors,
        };
    }

    /**
     * Get user growth metrics
     */
    async getUserGrowthMetrics(period: 'week' | 'month' | 'year' = 'month') {
        let startDate = new Date();

        switch (period) {
            case 'week':
                startDate.setDate(startDate.getDate() - 7);
                break;
            case 'month':
                startDate.setMonth(startDate.getMonth() - 1);
                break;
            case 'year':
                startDate.setFullYear(startDate.getFullYear() - 1);
                break;
        }

        const users = await User.find({
            createdAt: { $gte: startDate },
            role: { $in: [UserRole.CUSTOMER, UserRole.VENDOR] },
        }).sort({ createdAt: 1 });

        const dailyData: { [key: string]: { customers: number; vendors: number } } = {};

        users.forEach((user) => {
            const dateKey = user.createdAt.toISOString().split('T')[0];

            if (!dailyData[dateKey]) {
                dailyData[dateKey] = { customers: 0, vendors: 0 };
            }

            if (user.role === UserRole.CUSTOMER) {
                dailyData[dateKey].customers++;
            } else if (user.role === UserRole.VENDOR) {
                dailyData[dateKey].vendors++;
            }
        });

        return Object.entries(dailyData).map(([date, data]) => ({
            date,
            customers: data.customers,
            vendors: data.vendors,
            total: data.customers + data.vendors,
        }));
    }

    /**
     * Get booking statistics
     */
    async getBookingStatistics(period: 'week' | 'month' | 'year' = 'month') {
        let startDate = new Date();

        switch (period) {
            case 'week':
                startDate.setDate(startDate.getDate() - 7);
                break;
            case 'month':
                startDate.setMonth(startDate.getMonth() - 1);
                break;
            case 'year':
                startDate.setFullYear(startDate.getFullYear() - 1);
                break;
        }

        const bookings = await Booking.find({
            createdAt: { $gte: startDate },
        });

        const statusCounts = {
            pending: 0,
            confirmed: 0,
            cancelled: 0,
            completed: 0,
        };

        bookings.forEach((booking) => {
            if (booking.status === BookingStatus.PENDING_VENDOR) {
                statusCounts.pending++;
            } else if (booking.status === BookingStatus.CONFIRMED) {
                statusCounts.confirmed++;
            } else if (booking.status === BookingStatus.CANCELLED) {
                statusCounts.cancelled++;
            } else if (booking.status === BookingStatus.COMPLETED) {
                statusCounts.completed++;
            }
        });

        return {
            total: bookings.length,
            statusBreakdown: statusCounts,
            averageValue: bookings.reduce((sum, b) => sum + b.total, 0) / bookings.length || 0,
        };
    }
}

export const analyticsService = new AnalyticsService();
