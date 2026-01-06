import { Router } from 'express';
import { VendorController } from '../controllers/Vendor.controller';
import { ServiceController } from '../controllers/Service.controller';
import { AvailabilityController } from '../controllers/Availability.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '../models/User.model';
import { checkServiceLimit } from '../middleware/subscription.middleware';

const router = Router();

// All vendor routes require authentication and vendor role
const vendorAuth = [authenticate, authorize(UserRole.VENDOR)];

// ============================================
// VENDOR PROFILE ROUTES
// ============================================

/**
 * @route   POST/PUT /api/vendor/profile
 * @desc    Create or update vendor profile
 * @access  Private (Vendor only)
 */
router.post('/profile', vendorAuth, VendorController.createOrUpdateProfile);
router.put('/profile', vendorAuth, VendorController.createOrUpdateProfile);

/**
 * @route   GET /api/vendor/profile
 * @desc    Get authenticated vendor's profile
 * @access  Private (Vendor only)
 */
router.get('/profile', vendorAuth, VendorController.getMyProfile);

/**
 * @route   GET /api/vendor/profile/:id
 * @desc    Get vendor profile by ID (public info only)
 * @access  Public
 */
router.get('/profile/:id', VendorController.getProfileById);

// ============================================
// SERVICE ROUTES
// ============================================

/**
 * @route   POST /api/vendor/services
 * @desc    Create a new service
 * @access  Private (Vendor only)
 * @note    Checks subscription service limit
 */
router.post('/services', vendorAuth, checkServiceLimit, ServiceController.createService);

/**
 * @route   GET /api/vendor/services
 * @desc    Get all services for authenticated vendor
 * @access  Private (Vendor only)
 */
router.get('/services', vendorAuth, ServiceController.getMyServices);

/**
 * @route   GET /api/vendor/services/:id
 * @desc    Get service by ID
 * @access  Public
 */
router.get('/services/:id', ServiceController.getServiceById);

/**
 * @route   PUT /api/vendor/services/:id
 * @desc    Update a service
 * @access  Private (Vendor only)
 */
router.put('/services/:id', vendorAuth, ServiceController.updateService);

/**
 * @route   DELETE /api/vendor/services/:id
 * @desc    Delete a service (soft delete)
 * @access  Private (Vendor only)
 */
router.delete('/services/:id', vendorAuth, ServiceController.deleteService);

// ============================================
// AVAILABILITY ROUTES
// ============================================

/**
 * @route   POST /api/vendor/availability
 * @desc    Set or update availability for a service
 * @access  Private (Vendor only)
 */
router.post('/availability', vendorAuth, AvailabilityController.setAvailability);

/**
 * @route   POST /api/vendor/availability/bulk
 * @desc    Bulk set availability for multiple dates
 * @access  Private (Vendor only)
 */
router.post('/availability/bulk', vendorAuth, AvailabilityController.bulkSetAvailability);

/**
 * @route   GET /api/vendor/availability/:serviceId
 * @desc    Get availability for a service
 * @access  Public
 */
router.get('/availability/:serviceId', AvailabilityController.getAvailability);

export default router;
