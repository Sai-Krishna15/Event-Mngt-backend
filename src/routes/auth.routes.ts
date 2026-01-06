import { Router } from 'express';
import { sendOTP, verifyOTP, refreshToken, getCurrentUser } from '../controllers/Auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.post('/otp-send', sendOTP);
router.post('/otp-verify', verifyOTP);
router.post('/refresh', refreshToken);
router.get('/me', authenticate, getCurrentUser);

export default router;
