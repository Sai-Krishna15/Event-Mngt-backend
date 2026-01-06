import { Request, Response } from 'express';
import { Admin } from '../models/Admin.model';
import { AuditLog } from '../models/AuditLog.model';
import { OTPService } from '../services/OTP.service';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRY = '24h';

// Super Admins (hardcoded - these are the 3 main admins)
const SUPER_ADMINS = [
    { phone: '9999999991', email: 'superadmin1@eventhub.com', name: 'Super Admin 1' },
    { phone: '9999999992', email: 'superadmin2@eventhub.com', name: 'Super Admin 2' },
    { phone: '9999999993', email: 'superadmin3@eventhub.com', name: 'Super Admin 3' },
];

export class AdminAuthController {
    // Send OTP to admin phone
    static async sendOTP(req: Request, res: Response) {
        try {
            const { phone } = req.body;

            if (!phone) {
                return res.status(400).json({ error: 'Phone number is required' });
            }

            // Check if admin exists
            let admin = await Admin.findOne({ phone });

            // Check if it's a super admin phone
            const isSuperAdmin = SUPER_ADMINS.some(sa => sa.phone === phone);

            if (!admin && !isSuperAdmin) {
                return res.status(404).json({ error: 'Admin account not found' });
            }

            // Check if admin is blocked
            if (admin && admin.blockedUntil && admin.blockedUntil > new Date()) {
                return res.status(403).json({
                    error: 'Account is temporarily blocked. Please try again later.'
                });
            }

            // Send OTP
            await OTPService.sendOTP(phone, 'admin');

            res.status(200).json({ message: 'OTP sent successfully' });
        } catch (error: any) {
            console.error('Send OTP error:', error);
            res.status(500).json({ error: error.message || 'Failed to send OTP' });
        }
    }

    // Verify OTP and login
    static async verifyOTP(req: Request, res: Response) {
        try {
            const { phone, otp } = req.body;

            if (!phone || !otp) {
                return res.status(400).json({ error: 'Phone and OTP are required' });
            }

            // Verify OTP
            const isValid = await OTPService.verifyOTP(phone, otp, 'admin');

            if (!isValid) {
                // Find admin and increment login attempts
                let admin = await Admin.findOne({ phone });
                if (admin) {
                    admin.loginAttempts += 1;

                    // Block after 5 failed attempts for 1 hour
                    if (admin.loginAttempts >= 5) {
                        admin.blockedUntil = new Date(Date.now() + 60 * 60 * 1000);
                        await admin.save();
                        return res.status(403).json({
                            error: 'Too many failed attempts. Account blocked for 1 hour.'
                        });
                    }
                    await admin.save();
                }

                return res.status(400).json({ error: 'Invalid OTP' });
            }

            // Find or create admin
            let admin = await Admin.findOne({ phone });

            // Check if it's a super admin
            const superAdminData = SUPER_ADMINS.find(sa => sa.phone === phone);

            if (!admin && superAdminData) {
                // Create super admin account
                admin = await Admin.create({
                    phone: superAdminData.phone,
                    email: superAdminData.email,
                    name: superAdminData.name,
                    role: 'super_admin',
                    isActive: true,
                });
            }

            if (!admin) {
                return res.status(404).json({ error: 'Admin account not found' });
            }

            if (!admin.isActive) {
                return res.status(403).json({ error: 'Account is deactivated' });
            }

            // Reset login attempts and update last login
            admin.loginAttempts = 0;
            admin.blockedUntil = undefined;
            admin.lastLogin = new Date();
            await admin.save();

            // Generate JWT token
            const token = jwt.sign(
                {
                    id: admin._id,
                    email: admin.email,
                    role: admin.role,
                    permissions: admin.permissions,
                },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRY }
            );

            // Log successful login
            await AuditLog.create({
                adminId: admin._id,
                adminEmail: admin.email,
                adminName: admin.name,
                adminRole: admin.role,
                action: 'Login',
                resourceType: 'auth',
                resourceId: admin._id.toString(),
                ipAddress: req.ip || 'unknown',
                userAgent: req.headers['user-agent'] || 'unknown',
                status: 'success',
                timestamp: new Date(),
            });

            res.status(200).json({
                message: 'Login successful',
                token,
                admin: {
                    id: admin._id,
                    name: admin.name,
                    email: admin.email,
                    phone: admin.phone,
                    role: admin.role,
                    permissions: admin.permissions,
                },
            });
        } catch (error: any) {
            console.error('Verify OTP error:', error);
            res.status(500).json({ error: error.message || 'Failed to verify OTP' });
        }
    }

    // Get current admin info
    static async getMe(req: Request, res: Response) {
        try {
            const adminId = (req as any).admin.id;

            const admin = await Admin.findById(adminId).select('-loginAttempts -blockedUntil');

            if (!admin) {
                return res.status(404).json({ error: 'Admin not found' });
            }

            res.status(200).json({ admin });
        } catch (error: any) {
            console.error('Get me error:', error);
            res.status(500).json({ error: error.message || 'Failed to get admin info' });
        }
    }

    // Logout
    static async logout(req: Request, res: Response) {
        try {
            const adminId = (req as any).admin.id;
            const admin = await Admin.findById(adminId);

            if (admin) {
                // Log logout action
                await AuditLog.create({
                    adminId: admin._id,
                    adminEmail: admin.email,
                    adminName: admin.name,
                    adminRole: admin.role,
                    action: 'Logout',
                    resourceType: 'auth',
                    resourceId: admin._id.toString(),
                    ipAddress: req.ip || 'unknown',
                    userAgent: req.headers['user-agent'] || 'unknown',
                    status: 'success',
                    timestamp: new Date(),
                });
            }

            res.status(200).json({ message: 'Logout successful' });
        } catch (error: any) {
            console.error('Logout error:', error);
            res.status(500).json({ error: error.message || 'Failed to logout' });
        }
    }
}
