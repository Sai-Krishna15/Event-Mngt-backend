import express from 'express';
import {
    getSubscriptionPlans,
    createSubscription,
    getCurrentSubscription,
    upgradeSubscription,
    downgradeSubscription,
    renewSubscription,
    cancelSubscription,
    checkFeatureAccess,
} from '../controllers/Subscription.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

// Public routes
router.get('/plans', getSubscriptionPlans);

// Protected routes (require authentication)
router.post('/', authenticate, createSubscription);
router.get('/', authenticate, getCurrentSubscription);
router.put('/upgrade', authenticate, upgradeSubscription);
router.put('/downgrade', authenticate, downgradeSubscription);
router.put('/renew', authenticate, renewSubscription);
router.delete('/', authenticate, cancelSubscription);
router.get('/feature-access', authenticate, checkFeatureAccess);

export default router;
