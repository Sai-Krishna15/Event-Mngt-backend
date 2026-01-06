import { config } from '../config/env';

// Simple in-memory OTP storage (use Redis in production)
const otpStorage = new Map<string, { otp: string; attempts: number; expiresAt: number; userType: string }>();

class OTPServiceClass {
    generateOTP(): string {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    async storeOTP(phone: string, otp: string, userType: string = 'customer'): Promise<void> {
        const key = `otp:${phone}`;
        const expiryMs = config.otp.expiryMinutes * 60 * 1000;

        otpStorage.set(key, {
            otp,
            attempts: 0,
            expiresAt: Date.now() + expiryMs,
            userType,
        });

        console.log(`📱 OTP for ${phone} (${userType}): ${otp}`);
    }

    async verifyOTP(phone: string, otp: string, userType: string = 'customer'): Promise<boolean> {
        const key = `otp:${phone}`;
        const data = otpStorage.get(key);

        if (!data || data.expiresAt < Date.now()) {
            otpStorage.delete(key);
            return false;
        }

        if (data.userType !== userType) {
            return false;
        }

        if (data.attempts >= config.otp.maxAttempts) {
            otpStorage.delete(key);
            return false;
        }

        data.attempts += 1;

        if (data.otp !== otp) {
            otpStorage.set(key, data);
            return false;
        }

        otpStorage.delete(key);
        return true;
    }

    async sendOTP(phone: string, userType: string = 'customer'): Promise<string> {
        const otp = this.generateOTP();
        await this.storeOTP(phone, otp, userType);

        // In development, just log it
        if (config.nodeEnv === 'development') {
            console.log('\n╔════════════════════════════════╗');
            console.log(`║  OTP for ${phone} (${userType}): ${otp}  ║`);
            console.log('╚════════════════════════════════╝\n');
        }
        // In production, integrate with SMS gateway (Twilio/Firebase)

        return otp;
    }
}

export const OTPService = new OTPServiceClass();
