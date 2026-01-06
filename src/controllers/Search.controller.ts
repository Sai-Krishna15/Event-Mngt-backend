import { Request, Response } from 'express';
import { Service, ServiceCategory } from '../models/Service.model';
import { VendorProfile } from '../models/VendorProfile.model';

export class SearchController {
    /**
     * Advanced service search with filters
     * GET /api/search/services?q=ballroom&category=hall&city=Bangalore&minPrice=100000&maxPrice=200000&sortBy=price&page=1&limit=20
     */
    static async searchServices(req: Request, res: Response) {
        try {
            const {
                q, // Search query
                category,
                city,
                minPrice,
                maxPrice,
                minCapacity,
                minRating,
                sortBy = 'rating', // Default sort by rating
                page = 1,
                limit = 20,
            } = req.query;

            // Build query
            const query: any = { isActive: true };

            // Text search on name and description
            if (q) {
                query.$or = [
                    { name: { $regex: q, $options: 'i' } },
                    { description: { $regex: q, $options: 'i' } },
                ];
            }

            // Category filter
            if (category) {
                query.category = category;
            }

            // City filter
            if (city) {
                query.city = { $regex: city, $options: 'i' };
            }

            // Price range filter
            if (minPrice || maxPrice) {
                query.basePrice = {};
                if (minPrice) query.basePrice.$gte = Number(minPrice);
                if (maxPrice) query.basePrice.$lte = Number(maxPrice);
            }

            // Capacity filter
            if (minCapacity) {
                query.capacity = { $gte: Number(minCapacity) };
            }

            // Rating filter
            if (minRating) {
                query.rating = { $gte: Number(minRating) };
            }

            // Sorting
            let sort: any = {};
            switch (sortBy) {
                case 'price':
                    sort.basePrice = 1;
                    break;
                case '-price':
                    sort.basePrice = -1;
                    break;
                case 'rating':
                    sort.rating = -1;
                    break;
                case 'newest':
                    sort.createdAt = -1;
                    break;
                case 'popular':
                    sort.reviewCount = -1;
                    break;
                default:
                    sort.rating = -1;
            }

            // Pagination
            const pageNum = Number(page);
            const limitNum = Number(limit);
            const skip = (pageNum - 1) * limitNum;

            // Execute query
            const [services, total] = await Promise.all([
                Service.find(query)
                    .populate('vendorId', 'businessName rating totalBookings address.city address.state')
                    .sort(sort)
                    .skip(skip)
                    .limit(limitNum),
                Service.countDocuments(query),
            ]);

            return res.status(200).json({
                success: true,
                data: {
                    services,
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        pages: Math.ceil(total / limitNum),
                    },
                    filters: {
                        q,
                        category,
                        city,
                        priceRange: {
                            min: minPrice ? Number(minPrice) : undefined,
                            max: maxPrice ? Number(maxPrice) : undefined,
                        },
                        sortBy,
                    },
                },
            });
        } catch (error) {
            console.error('Search services error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to search services',
            });
        }
    }

    /**
     * Get all available categories with service counts
     * GET /api/search/categories
     */
    static async getCategories(req: Request, res: Response) {
        try {
            const categories = await Service.aggregate([
                { $match: { isActive: true } },
                {
                    $group: {
                        _id: '$category',
                        count: { $sum: 1 },
                        avgPrice: { $avg: '$basePrice' },
                        avgRating: { $avg: '$rating' },
                    },
                },
                { $sort: { count: -1 } },
            ]);

            const formattedCategories = categories.map((cat) => ({
                category: cat._id,
                count: cat.count,
                avgPrice: Math.round(cat.avgPrice),
                avgRating: Math.round(cat.avgRating * 10) / 10,
            }));

            return res.status(200).json({
                success: true,
                data: formattedCategories,
            });
        } catch (error) {
            console.error('Get categories error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch categories',
            });
        }
    }

    /**
     * Get all cities with service counts
     * GET /api/search/cities
     */
    static async getCities(req: Request, res: Response) {
        try {
            const cities = await Service.aggregate([
                { $match: { isActive: true } },
                {
                    $group: {
                        _id: '$city',
                        count: { $sum: 1 },
                        categories: { $addToSet: '$category' },
                    },
                },
                { $sort: { count: -1 } },
            ]);

            const formattedCities = cities.map((city) => ({
                city: city._id,
                count: city.count,
                categories: city.categories,
            }));

            return res.status(200).json({
                success: true,
                data: formattedCities,
            });
        } catch (error) {
            console.error('Get cities error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch cities',
            });
        }
    }

    /**
     * Get services by category
     * GET /api/search/category/:category?city=Bangalore&page=1&limit=20
     */
    static async getServicesByCategory(req: Request, res: Response) {
        try {
            const { category } = req.params;
            const { city, page = 1, limit = 20 } = req.query;

            const query: any = {
                category,
                isActive: true,
            };

            if (city) {
                query.city = { $regex: city, $options: 'i' };
            }

            const pageNum = Number(page);
            const limitNum = Number(limit);
            const skip = (pageNum - 1) * limitNum;

            const [services, total] = await Promise.all([
                Service.find(query)
                    .populate('vendorId', 'businessName rating totalBookings address.city')
                    .sort({ rating: -1 })
                    .skip(skip)
                    .limit(limitNum),
                Service.countDocuments(query),
            ]);

            return res.status(200).json({
                success: true,
                data: {
                    services,
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        pages: Math.ceil(total / limitNum),
                    },
                },
            });
        } catch (error) {
            console.error('Get services by category error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch services',
            });
        }
    }

    /**
     * Get services by city
     * GET /api/search/city/:city?category=hall&page=1&limit=20
     */
    static async getServicesByCity(req: Request, res: Response) {
        try {
            const { city } = req.params;
            const { category, page = 1, limit = 20 } = req.query;

            const query: any = {
                city: { $regex: city, $options: 'i' },
                isActive: true,
            };

            if (category) {
                query.category = category;
            }

            const pageNum = Number(page);
            const limitNum = Number(limit);
            const skip = (pageNum - 1) * limitNum;

            const [services, total] = await Promise.all([
                Service.find(query)
                    .populate('vendorId', 'businessName rating totalBookings address.city')
                    .sort({ rating: -1 })
                    .skip(skip)
                    .limit(limitNum),
                Service.countDocuments(query),
            ]);

            return res.status(200).json({
                success: true,
                data: {
                    services,
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        pages: Math.ceil(total / limitNum),
                    },
                },
            });
        } catch (error) {
            console.error('Get services by city error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch services',
            });
        }
    }

    /**
     * Get service details with vendor information
     * GET /api/search/services/:id
     */
    static async getServiceDetails(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const service = await Service.findOne({ _id: id, isActive: true }).populate(
                'vendorId',
                'businessName rating totalBookings address contactEmail'
            );

            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            return res.status(200).json({
                success: true,
                data: service,
            });
        } catch (error) {
            console.error('Get service details error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch service details',
            });
        }
    }

    /**
     * Get similar services (same category and city)
     * GET /api/search/services/:id/similar?limit=5
     */
    static async getSimilarServices(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { limit = 5 } = req.query;

            // Get the original service
            const service = await Service.findById(id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            // Find similar services
            const similarServices = await Service.find({
                _id: { $ne: id }, // Exclude current service
                category: service.category,
                city: service.city,
                isActive: true,
            })
                .populate('vendorId', 'businessName rating totalBookings')
                .sort({ rating: -1 })
                .limit(Number(limit));

            return res.status(200).json({
                success: true,
                data: similarServices,
            });
        } catch (error) {
            console.error('Get similar services error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch similar services',
            });
        }
    }
}
