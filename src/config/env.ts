import dotenv from 'dotenv';

dotenv.config();

export const config = {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/eventhub',

    jwtSecret: process.env.JWT_SECRET || 'default_secret_key',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    advancePaymentPercentage: parseInt(process.env.ADVANCE_PAYMENT_PERCENTAGE || '30'),
    platformCommissionPercentage: parseInt(process.env.PLATFORM_COMMISSION_PERCENTAGE || '15'),

    otp: {
        expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '5'),
        maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS || '3'),
    },

    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
    },
};
