import Razorpay from 'razorpay';

// Razorpay configuration
export const razorpayConfig = {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    currency: process.env.PAYMENT_CURRENCY || 'INR',
    timeout: parseInt(process.env.PAYMENT_TIMEOUT || '300000'),
};

// Validate Razorpay configuration
export const validateRazorpayConfig = (): boolean => {
    if (!razorpayConfig.keyId || !razorpayConfig.keySecret) {
        console.error('❌ Razorpay credentials not configured');
        return false;
    }
    return true;
};

// Initialize Razorpay instance
let razorpayInstance: Razorpay | null = null;

export const getRazorpayInstance = (): Razorpay => {
    if (!razorpayInstance) {
        if (!validateRazorpayConfig()) {
            throw new Error('Razorpay configuration is invalid');
        }

        razorpayInstance = new Razorpay({
            key_id: razorpayConfig.keyId,
            key_secret: razorpayConfig.keySecret,
        });

        console.log('✅ Razorpay instance initialized');
    }

    return razorpayInstance;
};

export default razorpayConfig;
