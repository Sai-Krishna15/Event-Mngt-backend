import { Request, Response } from 'express';
import { User } from '../models/User.model';
import { OTPService } from '../services/OTP.service';
import { jwtService } from '../services/JWT.service';

export const sendOTP = async (req: Request, res: Response) => {
    try {
        const { phone } = req.body;

        if (!phone || !/^[0-9]{10}$/.test(phone)) {
            return res.status(400).json({ error: 'Valid 10-digit phone number required' });
        }

        const otp = OTPService.generateOTP();
        await OTPService.storeOTP(phone, otp, 'customer');
        await OTPService.sendOTP(phone, 'customer');

        res.status(200).json({
            success: true,
            message: 'OTP sent successfully',
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const verifyOTP = async (req: Request, res: Response) => {
    try {
        const { phone, otp, fcmToken } = req.body;

        if (!phone || !/^[0-9]{10}$/.test(phone)) {
            return res.status(400).json({ error: 'Valid 10-digit phone number required' });
        }

        if (!otp || !/^[0-9]{6}$/.test(otp)) {
            return res.status(400).json({ error: 'Valid 6-digit OTP required' });
        }

        // 🎯 Auto-detect role from app source header
        const appType = req.headers['x-app-type'] as string;
        let detectedRole = 'customer'; // default

        switch (appType?.toLowerCase()) {
            case 'customer-app':
                detectedRole = 'customer';
                break;
            case 'vendor-app':
                detectedRole = 'vendor';
                break;
            case 'admin-dashboard':
                detectedRole = 'admin';
                break;
            default:
                // Fallback: check if role was provided in body (for testing/backward compatibility)
                detectedRole = req.body.role || 'customer';
        }

        const isValid = await OTPService.verifyOTP(phone, otp, 'customer');
        if (!isValid) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        let user = await User.findOne({ phone });
        let isNewUser = false;

        if (!user) {
            // 🆕 Create new user with auto-detected role
            user = await User.create({
                phone,
                role: detectedRole,
                verified: true,
                fcmToken: fcmToken || null,
            });
            isNewUser = true;
            console.log(`✅ New ${detectedRole} registered: ${phone} (from ${appType || 'manual'})`);
        } else {
            // 🔒 Existing user logging in - validate role matches app
            if (user.role !== detectedRole) {
                return res.status(403).json({
                    success: false,
                    error: `This account is registered as ${user.role}. Please use the ${user.role} app.`,
                });
            }

            // Update user
            user.verified = true;
            if (fcmToken) {
                user.fcmToken = fcmToken;
            }
            await user.save();
            console.log(`✅ ${user.role} logged in: ${phone} (from ${appType || 'manual'})`);
        }

        // Generate tokens
        const tokens = jwtService.generateTokens(user);

        res.status(200).json({
            success: true,
            message: isNewUser ? `${user.role} account created successfully` : 'Login successful',
            user: {
                id: user._id,
                phone: user.phone,
                role: user.role,
                verified: user.verified,
                isNewUser,
            },
            ...tokens,
        });
    } catch (error: any) {
        console.error('Verify OTP error:', error);
        res.status(400).json({ error: error.message });
    }
};

export const refreshToken = async (req: Request, res: Response) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ error: 'Refresh token required' });
        }

        const decoded = jwtService.verifyRefreshToken(refreshToken);
        const user = await User.findById(decoded.userId);

        if (!user || !user.verified) {
            return res.status(401).json({ error: 'Invalid refresh token' });
        }

        const tokens = jwtService.generateTokens(user);

        res.status(200).json({
            success: true,
            data: tokens,
        });
    } catch (error: any) {
        res.status(401).json({ error: error.message });
    }
};

export const getCurrentUser = async (req: any, res: Response) => {
    try {
        const user = req.user;

        res.status(200).json({
            success: true,
            data: {
                id: user._id,
                phone: user.phone,
                role: user.role,
                verified: user.verified,
            },
        });
    } catch (error: any) {
        res.status(500).json({ error: 'Failed to get user profile' });
    }
};
