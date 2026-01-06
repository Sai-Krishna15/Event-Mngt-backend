import { Router } from 'express';
import { CartController } from '../controllers/Cart.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '../models/User.model';

const router = Router();

// All cart routes require customer authentication
router.use(authenticate, authorize(UserRole.CUSTOMER));

// ============================================
// CART MANAGEMENT
// ============================================

/**
 * @route   POST /api/cart
 * @desc    Add service to cart
 * @access  Customer only
 */
router.post('/', CartController.addToCart);

/**
 * @route   GET /api/cart
 * @desc    Get customer's cart
 * @access  Customer only
 */
router.get('/', CartController.getCart);

/**
 * @route   PUT /api/cart/:itemId
 * @desc    Update cart item
 * @access  Customer only
 */
router.put('/:itemId', CartController.updateCartItem);

/**
 * @route   DELETE /api/cart/:itemId
 * @desc    Remove item from cart
 * @access  Customer only
 */
router.delete('/:itemId', CartController.removeFromCart);

/**
 * @route   DELETE /api/cart
 * @desc    Clear entire cart
 * @access  Customer only
 */
router.delete('/', CartController.clearCart);

export default router;
