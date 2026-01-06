import { Response } from 'express';
import { Availability, SlotStatus } from '../models/Availability.model';
import { Service } from '../models/Service.model';
import { VendorProfile } from '../models/VendorProfile.model';
import { AuthRequest } from '../middleware/auth.middleware';

export class AvailabilityController {
    /**
     * Set or update availability for a service
     * POST /api/vendor/availability
     */
    static async setAvailability(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;
            const { serviceId, date, isFullDayService, slots } = req.body;

            // Validate required fields
            if (!serviceId || !date) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: serviceId and date',
                });
            }

            // Find vendor profile
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            // Verify service ownership
            const service = await Service.findById(serviceId);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            if (service.vendorId.toString() !== vendorProfile._id.toString()) {
                return res.status(403).json({
                    success: false,
                    error: 'You do not have permission to manage this service',
                });
            }

            // Parse date
            const availabilityDate = new Date(date);
            if (isNaN(availabilityDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid date format',
                });
            }

            // Check if availability already exists for this date
            let availability = await Availability.findOne({
                serviceId,
                date: availabilityDate,
            });

            if (availability) {
                // Update existing availability
                availability.isFullDayService = isFullDayService ?? availability.isFullDayService;
                availability.slots = slots || availability.slots;
                await availability.save();

                return res.status(200).json({
                    success: true,
                    message: 'Availability updated successfully',
                    data: availability,
                });
            } else {
                // Create new availability
                availability = await Availability.create({
                    serviceId,
                    date: availabilityDate,
                    isFullDayService: isFullDayService ?? true,
                    slots: slots || [],
                });

                return res.status(201).json({
                    success: true,
                    message: 'Availability created successfully',
                    data: availability,
                });
            }
        } catch (error: any) {
            // Handle duplicate key error
            if (error.code === 11000) {
                return res.status(400).json({
                    success: false,
                    error: 'Availability for this service and date already exists',
                });
            }

            console.error('Set availability error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to set availability',
            });
        }
    }

    /**
     * Get availability for a service
     * GET /api/vendor/availability/:serviceId?date=YYYY-MM-DD&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
     */
    static async getAvailability(req: AuthRequest, res: Response) {
        try {
            const { serviceId } = req.params;
            const { date, startDate, endDate } = req.query;

            // Verify service exists
            const service = await Service.findById(serviceId);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            let query: any = { serviceId };

            // If specific date is provided
            if (date) {
                const specificDate = new Date(date as string);
                if (isNaN(specificDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        error: 'Invalid date format',
                    });
                }
                query.date = specificDate;
            }
            // If date range is provided
            else if (startDate && endDate) {
                const start = new Date(startDate as string);
                const end = new Date(endDate as string);

                if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                    return res.status(400).json({
                        success: false,
                        error: 'Invalid date format',
                    });
                }

                query.date = { $gte: start, $lte: end };
            }

            const availability = await Availability.find(query).sort({ date: 1 });

            return res.status(200).json({
                success: true,
                data: availability,
            });
        } catch (error) {
            console.error('Get availability error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch availability',
            });
        }
    }

    /**
     * Bulk set availability for multiple dates
     * POST /api/vendor/availability/bulk
     */
    static async bulkSetAvailability(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;
            const { serviceId, dates, isFullDayService, slots } = req.body;

            // Validate required fields
            if (!serviceId || !dates || !Array.isArray(dates)) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: serviceId and dates array',
                });
            }

            // Find vendor profile
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            // Verify service ownership
            const service = await Service.findById(serviceId);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            if (service.vendorId.toString() !== vendorProfile._id.toString()) {
                return res.status(403).json({
                    success: false,
                    error: 'You do not have permission to manage this service',
                });
            }

            const results = [];

            for (const dateStr of dates) {
                const availabilityDate = new Date(dateStr);
                if (isNaN(availabilityDate.getTime())) {
                    results.push({
                        date: dateStr,
                        success: false,
                        error: 'Invalid date format',
                    });
                    continue;
                }

                try {
                    // Check if availability exists
                    let availability = await Availability.findOne({
                        serviceId,
                        date: availabilityDate,
                    });

                    if (availability) {
                        // Update
                        availability.isFullDayService = isFullDayService ?? availability.isFullDayService;
                        availability.slots = slots || availability.slots;
                        await availability.save();
                        results.push({
                            date: dateStr,
                            success: true,
                            action: 'updated',
                        });
                    } else {
                        // Create
                        await Availability.create({
                            serviceId,
                            date: availabilityDate,
                            isFullDayService: isFullDayService ?? true,
                            slots: slots || [],
                        });
                        results.push({
                            date: dateStr,
                            success: true,
                            action: 'created',
                        });
                    }
                } catch (err: any) {
                    results.push({
                        date: dateStr,
                        success: false,
                        error: err.message,
                    });
                }
            }

            return res.status(200).json({
                success: true,
                message: 'Bulk availability operation completed',
                data: results,
            });
        } catch (error) {
            console.error('Bulk set availability error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to set bulk availability',
            });
        }
    }
}
