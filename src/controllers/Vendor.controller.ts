import { Response } from 'express';
import { VendorProfile, KYCStatus } from '../models/VendorProfile.model';
import { AuthRequest } from '../middleware/auth.middleware';
import { UserRole } from '../models/User.model';

export class VendorController {
    /**
     * Create or update vendor profile
     * POST/PUT /api/vendor/profile
     */
    static async createOrUpdateProfile(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;
            const {
                businessName,
                gstin,
                pan,
                bankDetails,
                address,
                contactEmail,
            } = req.body;

            // Validate required fields
            if (!businessName || !gstin || !pan || !bankDetails || !address) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields',
                });
            }

            // Check if profile exists
            let vendorProfile = await VendorProfile.findOne({ userId });

            if (vendorProfile) {
                // Update existing profile
                vendorProfile.businessName = businessName;
                vendorProfile.gstin = gstin;
                vendorProfile.pan = pan;
                vendorProfile.bankDetails = bankDetails;
                vendorProfile.address = address;
                if (contactEmail) vendorProfile.contactEmail = contactEmail;

                await vendorProfile.save();

                return res.status(200).json({
                    success: true,
                    message: 'Vendor profile updated successfully',
                    data: vendorProfile,
                });
            } else {
                // Create new profile
                vendorProfile = await VendorProfile.create({
                    userId,
                    businessName,
                    gstin,
                    pan,
                    bankDetails,
                    address,
                    contactEmail,
                    kycStatus: KYCStatus.PENDING,
                });

                return res.status(201).json({
                    success: true,
                    message: 'Vendor profile created successfully',
                    data: vendorProfile,
                });
            }
        } catch (error: any) {
            // Handle duplicate key errors
            if (error.code === 11000) {
                const field = Object.keys(error.keyPattern)[0];
                return res.status(400).json({
                    success: false,
                    error: `${field} already exists`,
                });
            }

            console.error('Create/Update vendor profile error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to create/update vendor profile',
            });
        }
    }

    /**
     * Get authenticated vendor's profile
     * GET /api/vendor/profile
     */
    static async getMyProfile(req: AuthRequest, res: Response) {
        try {
            const userId = req.user._id;

            const vendorProfile = await VendorProfile.findOne({ userId }).populate(
                'userId',
                'phone role'
            );

            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            return res.status(200).json({
                success: true,
                data: vendorProfile,
            });
        } catch (error) {
            console.error('Get vendor profile error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch vendor profile',
            });
        }
    }

    /**
     * Get vendor profile by ID (public)
     * GET /api/vendor/profile/:id
     */
    static async getProfileById(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;

            const vendorProfile = await VendorProfile.findById(id)
                .populate('userId', 'phone')
                .populate('services');

            if (!vendorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Vendor profile not found',
                });
            }

            // Only return public information
            const publicProfile = {
                _id: vendorProfile._id,
                businessName: vendorProfile.businessName,
                rating: vendorProfile.rating,
                totalBookings: vendorProfile.totalBookings,
                address: {
                    city: vendorProfile.address.city,
                    state: vendorProfile.address.state,
                },
                services: vendorProfile.services,
                kycStatus: vendorProfile.kycStatus,
                isActive: vendorProfile.isActive,
            };

            return res.status(200).json({
                success: true,
                data: publicProfile,
            });
        } catch (error) {
            console.error('Get vendor profile by ID error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch vendor profile',
            });
        }
    }
}
