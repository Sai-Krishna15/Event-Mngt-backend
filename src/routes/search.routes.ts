import { Router } from 'express';
import { SearchController } from '../controllers/Search.controller';

const router = Router();

// All search routes are public (no authentication required)

// ============================================
// ADVANCED SEARCH
// ============================================

/**
 * @route   GET /api/search/services
 * @desc    Advanced service search with filters
 * @query   q, category, city, minPrice, maxPrice, minCapacity, minRating, sortBy, page, limit
 * @access  Public
 */
router.get('/services', SearchController.searchServices);

// ============================================
// CATEGORIES & CITIES
// ============================================

/**
 * @route   GET /api/search/categories
 * @desc    Get all categories with counts and stats
 * @access  Public
 */
router.get('/categories', SearchController.getCategories);

/**
 * @route   GET /api/search/cities
 * @desc    Get all cities with service counts
 * @access  Public
 */
router.get('/cities', SearchController.getCities);

// ============================================
// BROWSE BY CATEGORY/CITY
// ============================================

/**
 * @route   GET /api/search/category/:category
 * @desc    Get services by category
 * @query   city, page, limit
 * @access  Public
 */
router.get('/category/:category', SearchController.getServicesByCategory);

/**
 * @route   GET /api/search/city/:city
 * @desc    Get services by city
 * @query   category, page, limit
 * @access  Public
 */
router.get('/city/:city', SearchController.getServicesByCity);

// ============================================
// SERVICE DETAILS & DISCOVERY
// ============================================

/**
 * @route   GET /api/search/services/:id/similar
 * @desc    Get similar services
 * @query   limit
 * @access  Public
 */
router.get('/services/:id/similar', SearchController.getSimilarServices);

/**
 * @route   GET /api/search/services/:id
 * @desc    Get service details
 * @access  Public
 */
router.get('/services/:id', SearchController.getServiceDetails);

export default router;
