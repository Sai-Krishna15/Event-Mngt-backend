import express from 'express';
import { AdminAuthController } from '../controllers/AdminAuth.controller';
import { AdminManagementController } from '../controllers/AdminManagement.controller';
import { authMiddleware, requireSuperAdmin } from '../middleware/adminAuth.middleware';

const router = express.Router();

// ============================================
// Admin Authentication Routes (Public)
// ============================================

// Send OTP
router.post('/otp-send', AdminAuthController.sendOTP);

// Verify OTP and Login
router.post('/otp-verify', AdminAuthController.verifyOTP);

// Get current admin info (Protected)
router.get('/me', authMiddleware, AdminAuthController.getMe);

// Logout (Protected)
router.post('/logout', authMiddleware, AdminAuthController.logout);

// ============================================
// Admin Management Routes (Super Admin Only)
// ============================================

// Get all admins
router.get('/admins', authMiddleware, requireSuperAdmin, AdminManagementController.getAllAdmins);

// Create new admin/sub-admin
router.post('/admins', authMiddleware, requireSuperAdmin, AdminManagementController.createAdmin);

// Update admin permissions
router.put('/admins/:id', authMiddleware, requireSuperAdmin, AdminManagementController.updateAdmin);

// Delete admin
router.delete('/admins/:id', authMiddleware, requireSuperAdmin, AdminManagementController.deleteAdmin);

export default router;
