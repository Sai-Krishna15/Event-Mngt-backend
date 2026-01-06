import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Subscription, SubscriptionTier, SubscriptionStatus, SUBSCRIPTION_PLANS } from '../models/Subscription.model';
import { VendorProfile } from '../models/VendorProfile.model';
import { Service } from '../models/Service.model';
import mongoose from 'mongoose';

// Get all subscription plans (public)
export const getSubscriptionPlans = async (req: AuthRequest, res: Response) => {
    try {
        const plans = Object.entries(SUBSCRIPTION_PLANS).map(([tier, details]) => ({
            tier,
            ...details,
        }));

        res.status(200).json({
            success: true,
            data: plans,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch subscription plans',
            error: error.message,
        });
    }
};

// Create a new subscription for vendor
export const createSubscription = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const { tier, paymentMethod, transactionId } = req.body;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        // Validate tier
        if (!Object.values(SubscriptionTier).includes(tier)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription tier',
            });
        }

        // Check if vendor already has an active subscription
        const existingSubscription = await Subscription.findOne({
            vendorId,
            status: SubscriptionStatus.ACTIVE,
            endDate: { $gt: new Date() },
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription. Please upgrade or wait for it to expire.',
            });
        }

        // Get plan details
        const plan = SUBSCRIPTION_PLANS[tier as SubscriptionTier];
        const startDate = new Date();
        const endDate = new Date(startDate.getTime() + plan.duration * 24 * 60 * 60 * 1000);

        // Create subscription
        const subscription = await Subscription.create({
            vendorId,
            tier,
            status: SubscriptionStatus.ACTIVE,
            startDate,
            endDate,
            autoRenew: false,
            features: plan.features,
            paymentHistory: [
                {
                    amount: plan.price,
                    paymentDate: new Date(),
                    paymentMethod: paymentMethod || 'manual',
                    transactionId: transactionId || undefined,
                    status: 'success',
                },
            ],
        });

        // Update vendor profile
        await VendorProfile.findByIdAndUpdate(vendorId, {
            subscriptionId: subscription._id,
            subscriptionTier: tier,
            subscriptionStatus: SubscriptionStatus.ACTIVE,
        });

        res.status(201).json({
            success: true,
            message: 'Subscription created successfully',
            data: subscription,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to create subscription',
            error: error.message,
        });
    }
};

// Get current subscription
export const getCurrentSubscription = async (req: AuthRequest, res: Response) => {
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
        }).sort({ createdAt: -1 });

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found',
            });
        }

        // Check if expired
        const isExpired = subscription.endDate < new Date();
        if (isExpired && subscription.status === SubscriptionStatus.ACTIVE) {
            subscription.status = SubscriptionStatus.EXPIRED;
            await subscription.save();

            // Update vendor profile
            await VendorProfile.findByIdAndUpdate(vendorId, {
                subscriptionStatus: SubscriptionStatus.EXPIRED,
            });
        }

        res.status(200).json({
            success: true,
            data: subscription,
            isExpired,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch subscription',
            error: error.message,
        });
    }
};

// Upgrade subscription
export const upgradeSubscription = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const { newTier, paymentMethod, transactionId } = req.body;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        // Validate tier
        if (!Object.values(SubscriptionTier).includes(newTier)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription tier',
            });
        }

        // Get current subscription
        const currentSubscription = await Subscription.findOne({
            vendorId,
            status: SubscriptionStatus.ACTIVE,
        });

        if (!currentSubscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found. Please create a subscription first.',
            });
        }

        // Validate upgrade (can't downgrade using this endpoint)
        const tierOrder = {
            [SubscriptionTier.BASIC]: 1,
            [SubscriptionTier.PRO]: 2,
            [SubscriptionTier.ULTRA_PRO]: 3,
        };

        if (tierOrder[newTier as SubscriptionTier] <= tierOrder[currentSubscription.tier]) {
            return res.status(400).json({
                success: false,
                message: 'New tier must be higher than current tier. Use downgrade endpoint for downgrading.',
            });
        }

        // Get new plan details
        const newPlan = SUBSCRIPTION_PLANS[newTier as SubscriptionTier];

        // Update subscription
        currentSubscription.tier = newTier;
        currentSubscription.features = newPlan.features;
        currentSubscription.paymentHistory.push({
            amount: newPlan.price,
            paymentDate: new Date(),
            paymentMethod: paymentMethod || 'manual',
            transactionId: transactionId || undefined,
            status: 'success',
        });

        // Extend end date by plan duration
        const newEndDate = new Date(currentSubscription.endDate.getTime() + newPlan.duration * 24 * 60 * 60 * 1000);
        currentSubscription.endDate = newEndDate;

        await currentSubscription.save();

        // Update vendor profile
        await VendorProfile.findByIdAndUpdate(vendorId, {
            subscriptionTier: newTier,
        });

        res.status(200).json({
            success: true,
            message: 'Subscription upgraded successfully',
            data: currentSubscription,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to upgrade subscription',
            error: error.message,
        });
    }
};

// Downgrade subscription
export const downgradeSubscription = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const { newTier } = req.body;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        // Validate tier
        if (!Object.values(SubscriptionTier).includes(newTier)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription tier',
            });
        }

        // Get current subscription
        const currentSubscription = await Subscription.findOne({
            vendorId,
            status: SubscriptionStatus.ACTIVE,
        });

        if (!currentSubscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found',
            });
        }

        // Validate downgrade
        const tierOrder = {
            [SubscriptionTier.BASIC]: 1,
            [SubscriptionTier.PRO]: 2,
            [SubscriptionTier.ULTRA_PRO]: 3,
        };

        if (tierOrder[newTier as SubscriptionTier] >= tierOrder[currentSubscription.tier]) {
            return res.status(400).json({
                success: false,
                message: 'New tier must be lower than current tier. Use upgrade endpoint for upgrading.',
            });
        }

        // Check if vendor's service count exceeds new tier limit
        const serviceCount = await Service.countDocuments({ vendorId });
        const newPlan = SUBSCRIPTION_PLANS[newTier as SubscriptionTier];

        if (newPlan.features.maxServices !== -1 && serviceCount > newPlan.features.maxServices) {
            return res.status(400).json({
                success: false,
                message: `Cannot downgrade. You have ${serviceCount} services but ${newPlan.name} tier allows only ${newPlan.features.maxServices}. Please delete some services first.`,
            });
        }

        // Update subscription (downgrade takes effect immediately)
        currentSubscription.tier = newTier;
        currentSubscription.features = newPlan.features;
        await currentSubscription.save();

        // Update vendor profile
        await VendorProfile.findByIdAndUpdate(vendorId, {
            subscriptionTier: newTier,
        });

        res.status(200).json({
            success: true,
            message: 'Subscription downgraded successfully. Changes are effective immediately.',
            data: currentSubscription,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to downgrade subscription',
            error: error.message,
        });
    }
};

// Renew subscription
export const renewSubscription = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const { paymentMethod, transactionId } = req.body;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        // Get current subscription
        const currentSubscription = await Subscription.findOne({
            vendorId,
        }).sort({ createdAt: -1 });

        if (!currentSubscription) {
            return res.status(404).json({
                success: false,
                message: 'No subscription found. Please create a subscription first.',
            });
        }

        // Get plan details
        const plan = SUBSCRIPTION_PLANS[currentSubscription.tier];

        // Calculate new dates
        const now = new Date();
        const startDate = currentSubscription.endDate > now ? currentSubscription.endDate : now;
        const endDate = new Date(startDate.getTime() + plan.duration * 24 * 60 * 60 * 1000);

        // Update subscription
        currentSubscription.status = SubscriptionStatus.ACTIVE;
        currentSubscription.startDate = startDate;
        currentSubscription.endDate = endDate;
        currentSubscription.paymentHistory.push({
            amount: plan.price,
            paymentDate: new Date(),
            paymentMethod: paymentMethod || 'manual',
            transactionId: transactionId || undefined,
            status: 'success',
        });

        await currentSubscription.save();

        // Update vendor profile
        await VendorProfile.findByIdAndUpdate(vendorId, {
            subscriptionStatus: SubscriptionStatus.ACTIVE,
        });

        res.status(200).json({
            success: true,
            message: 'Subscription renewed successfully',
            data: currentSubscription,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to renew subscription',
            error: error.message,
        });
    }
};

// Cancel subscription
export const cancelSubscription = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;

        if (!vendorId) {
            return res.status(400).json({
                success: false,
                message: 'Vendor profile not found',
            });
        }

        // Get current subscription
        const currentSubscription = await Subscription.findOne({
            vendorId,
            status: SubscriptionStatus.ACTIVE,
        });

        if (!currentSubscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found',
            });
        }

        // Update subscription status
        currentSubscription.status = SubscriptionStatus.CANCELLED;
        currentSubscription.autoRenew = false;
        await currentSubscription.save();

        // Update vendor profile
        await VendorProfile.findByIdAndUpdate(vendorId, {
            subscriptionStatus: SubscriptionStatus.CANCELLED,
        });

        res.status(200).json({
            success: true,
            message: 'Subscription cancelled successfully. You can continue using services until the end date.',
            data: currentSubscription,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to cancel subscription',
            error: error.message,
        });
    }
};

// Check feature access
export const checkFeatureAccess = async (req: AuthRequest, res: Response) => {
    try {
        const vendorId = req.user?.vendorId;
        const { feature } = req.query;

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
                hasAccess: false,
            });
        }

        // Check specific feature if requested
        let hasAccess = true;
        let featureValue = null;

        if (feature && subscription.features) {
            featureValue = (subscription.features as any)[feature as string];
            hasAccess = featureValue !== undefined && featureValue !== false;
        }

        res.status(200).json({
            success: true,
            hasAccess,
            feature: feature || 'all',
            featureValue,
            currentTier: subscription.tier,
            features: subscription.features,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Failed to check feature access',
            error: error.message,
        });
    }
};
