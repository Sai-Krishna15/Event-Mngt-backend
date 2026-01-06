import { Response } from 'express';
import { Service } from '../models/Service.model';
import { VendorProfile } from '../models/VendorProfile.model';
import { AuthRequest } from '../middleware/auth.middleware';
import mongoose from 'mongoose';

export class ServiceController {
    /**
     * Create a new service
     * POST /api/vendor/services
     */
    static async createService(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;

            // Find vendor profile
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found. Please create a vendor profile first.',
                });
            }

            const {
                category,
                name,
                description,
                priceType,
                basePrice,
                photos,
                capacity,
                packageDetails,
                city,
            } = req.body;

            // Validate required fields
            if (!category || !name || !description || !priceType || !basePrice || !city) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields',
                });
            }

            // Create service
            const service = await Service.create({
                vendorId: vendorProfile._id,
                category,
                name,
                description,
                priceType,
                basePrice,
                photos: photos || [],
                capacity,
                packageDetails: packageDetails || {},
                city,
            });

            // Add service to vendor profile
            vendorProfile.services.push(service._id as mongoose.Types.ObjectId);
            await vendorProfile.save();

            return res.status(201).json({
                success: true,
                message: 'Service created successfully',
                data: service,
            });
        } catch (error) {
            console.error('Create service error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to create service',
            });
        }
    }

    /**
     * Update a service
     * PUT /api/vendor/services/:id
     */
    static async updateService(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;
            const { id } = req.params;

            // Find vendor profile
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            // Find service and verify ownership
            const service = await Service.findById(id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            if (service.vendorId.toString() !== vendorProfile._id.toString()) {
                return res.status(403).json({
                    success: false,
                    error: 'You do not have permission to update this service',
                });
            }

            // Update service
            const {
                category,
                name,
                description,
                priceType,
                basePrice,
                photos,
                capacity,
                packageDetails,
                city,
                isActive,
            } = req.body;

            if (category) service.category = category;
            if (name) service.name = name;
            if (description) service.description = description;
            if (priceType) service.priceType = priceType;
            if (basePrice !== undefined) service.basePrice = basePrice;
            if (photos) service.photos = photos;
            if (capacity !== undefined) service.capacity = capacity;
            if (packageDetails) service.packageDetails = packageDetails;
            if (city) service.city = city;
            if (isActive !== undefined) service.isActive = isActive;

            await service.save();

            return res.status(200).json({
                success: true,
                message: 'Service updated successfully',
                data: service,
            });
        } catch (error) {
            console.error('Update service error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to update service',
            });
        }
    }

    /**
     * Delete a service (soft delete)
     * DELETE /api/vendor/services/:id
     */
    static async deleteService(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;
            const { id } = req.params;

            // Find vendor profile
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            // Find service and verify ownership
            const service = await Service.findById(id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found',
                });
            }

            if (service.vendorId.toString() !== vendorProfile._id.toString()) {
                return res.status(403).json({
                    success: false,
                    error: 'You do not have permission to delete this service',
                });
            }

            // Soft delete - set isActive to false
            service.isActive = false;
            await service.save();

            // Remove from vendor profile services array
            vendorProfile.services = vendorProfile.services.filter(
                (serviceId) => serviceId.toString() !== id
            );
            await vendorProfile.save();

            return res.status(200).json({
                success: true,
                message: 'Service deleted successfully',
            });
        } catch (error) {
            console.error('Delete service error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to delete service',
            });
        }
    }

    /**
     * Get all services for authenticated vendor
     * GET /api/vendor/services
     */
    static async getMyServices(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;

            // Find vendor profile
            const vendorProfile = await VendorProfile.findOne({ userId });
            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            // Get all services for this vendor
            const services = await Service.find({ vendorId: vendorProfile._id });

            return res.status(200).json({
                success: true,
                data: services,
            });
        } catch (error) {
            console.error('Get vendor services error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch services',
            });
        }
    }

    /**
     * Get service by ID (public)
     * GET /api/vendor/services/:id
     */
    static async getServiceById(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;

            const service = await Service.findById(id).populate(
                'vendorId',
                'businessName rating totalBookings address.city address.state'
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
            console.error('Get service by ID error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch service',
            });
        }
    }
}
