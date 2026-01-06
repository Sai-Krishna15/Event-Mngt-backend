import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import { Subscription, SubscriptionStatus } from '../models/Subscription.model';
import { Service } from '../models/Service.model';

// Middleware to check if vendor has an active subscription
export const checkActiveSubscription = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const vendorId = req.user?.vendorId;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        const subscription = await Subscription.findOne({
            vendorId,
            status: SubscriptionStatus.ACTIVE,
            endDate: { $gt: new Date() },
        });

        if (!subscription) {
            return res.status(403).json({
                success: false,
                message: 'No active subscription found. Please subscribe to a plan to continue.',
            });
        }

        // Attach subscription to request for use in controllers
        req.subscription = subscription;
        next();
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to verify subscription',
            error: error.message,
        });
    }
};

// Middleware to check service creation limit
export const checkServiceLimit = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const vendorId = req.user?.vendorId;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        const subscription = await Subscription.findOne({
            vendorId,
            status: SubscriptionStatus.ACTIVE,
            endDate: { $gt: new Date() },
        });

        if (!subscription) {
            return res.status(403).json({
                success: false,
                message: 'No active subscription found. Please subscribe to a plan to create services.',
            });
        }

        // Check if unlimited services (-1)
        if (subscription.features.maxServices === -1) {
            req.subscription = subscription;
            return next();
        }

        // Count current services
        const serviceCount = await Service.countDocuments({ vendorId });

        if (serviceCount >= subscription.features.maxServices) {
            return res.status(403).json({
                success: false,
                message: `Service limit reached. Your ${subscription.tier} plan allows ${subscription.features.maxServices} services. Please upgrade your subscription to add more services.`,
                currentCount: serviceCount,
                maxAllowed: subscription.features.maxServices,
                tier: subscription.tier,
            });
        }

        // Attach subscription to request
        req.subscription = subscription;
        next();
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to verify service limit',
            error: error.message,
        });
    }
};

// Middleware to check specific feature access
export const checkFeatureAccess = (featureName: string, requiredValue?: any) => {
    return async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
            const vendorId = req.user?.vendorId;

            if (!vendorId) {
                return res.status(400).json({
                    success: false,
                    message: 'Vendor profile not found',
                });
            }

            const subscription = await Subscription.findOne({
                vendorId,
                status: SubscriptionStatus.ACTIVE,
                endDate: { $gt: new Date() },
            });

            if (!subscription) {
                return res.status(403).json({
                    success: false,
                    message: 'No active subscription found',
                });
            }

            // Check if feature exists
            const featureValue = (subscription.features as any)[featureName];

            if (featureValue === undefined) {
                return res.status(403).json({
                    success: false,
                    message: `Feature '${featureName}' not found in subscription`,
                });
            }

            // If required value is specified, check if it matches
            if (requiredValue !== undefined) {
                if (featureValue !== requiredValue) {
                    return res.status(403).json({
                        success: false,
                        message: `This feature requires ${featureName}: ${requiredValue}. Your current plan has ${featureName}: ${featureValue}`,
                        tier: subscription.tier,
                    });
                }
            } else {
                // For boolean features, check if true
                if (typeof featureValue === 'boolean' && !featureValue) {
                    return res.status(403).json({
                        success: false,
                        message: `This feature is not available in your current plan. Please upgrade to access ${featureName}.`,
                        tier: subscription.tier,
                    });
                }
            }

            // Attach subscription to request
            req.subscription = subscription;
            next();
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: 'Failed to verify feature access',
                error: error.message,
            });
        }
    };
};

// Optional: Middleware to check subscription but allow access (just warn)
export const checkSubscriptionOptional = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const vendorId = req.user?.vendorId;

        if (vendorId) {
            const subscription = await Subscription.findOne({
                vendorId,
                status: SubscriptionStatus.ACTIVE,
                endDate: { $gt: new Date() },
            });

            if (subscription) {
                req.subscription = subscription;
            }
        }

        next();
    } catch (error: any) {
        // Don't block request, just log error
        console.error('Error checking subscription:', error);
        next();
    }
};
