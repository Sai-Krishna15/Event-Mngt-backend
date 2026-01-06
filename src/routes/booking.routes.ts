import { Router } from 'express';
import { BookingController } from '../controllers/Booking.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '../models/User.model';

const router = Router();

// All booking routes require authentication
router.use(authenticate);

// ============================================
// CUSTOMER BOOKING ROUTES
// ============================================

/**
 * @route   POST /api/bookings
 * @desc    Create booking from cart
 * @access  Customer only
 */
router.post('/', authorize(UserRole.CUSTOMER), BookingController.createBooking);

/**
 * @route   GET /api/bookings
 * @desc    Get customer's bookings
 * @access  Customer only
 */
router.get('/', authorize(UserRole.CUSTOMER), BookingController.getMyBookings);

/**
 * @route   GET /api/bookings/:id
 * @desc    Get booking details
 * @access  Customer or Vendor (ownership verified in controller)
 */
router.get('/:id', BookingController.getBookingDetails);

/**
 * @route   DELETE /api/bookings/:id
 * @desc    Cancel booking
 * @access  Customer only
 */
router.delete('/:id', authorize(UserRole.CUSTOMER), BookingController.cancelBooking);

// ============================================
// VENDOR BOOKING ROUTES
// ============================================

/**
 * @route   GET /api/bookings/vendor
 * @desc    Get vendor's bookings
 * @access  Vendor only
 */
router.get('/vendor/list', authorize(UserRole.VENDOR), BookingController.getVendorBookings);

/**
 * @route   PUT /api/bookings/:id/status
 * @desc    Update booking status (vendor confirmation)
 * @access  Vendor only
 */
router.put('/:id/status', authorize(UserRole.VENDOR), BookingController.updateBookingStatus);

export default router;
