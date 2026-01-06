import { Router, Request, Response } from 'express';
import authRoutes from './auth.routes';
import vendorRoutes from './vendor.routes';
import searchRoutes from './search.routes';
import cartRoutes from './cart.routes';
import bookingRoutes from './booking.routes';
import subscriptionRoutes from './subscription.routes';
import paymentRoutes from './payment.routes';
import reviewRoutes from './review.routes';
import adminRoutes from './admin.routes';
import notificationRoutes from './notification.routes';
import adminPanelRoutes from './adminPanel.routes';

const router = Router();

router.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'EventHub API is running',
        timestamp: new Date().toISOString(),
    });
});

router.use('/auth', authRoutes);
router.use('/vendor', vendorRoutes);
router.use('/search', searchRoutes);
router.use('/cart', cartRoutes);
router.use('/bookings', bookingRoutes);
router.use('/subscription', subscriptionRoutes);
router.use('/payment', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin-panel', adminPanelRoutes);

export default router;
