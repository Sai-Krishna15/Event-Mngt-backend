import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../services/JWT.service';
import { User, UserRole } from '../models/User.model';

export interface AuthRequest extends Request {
    user?: any;
    subscription?: any;
}

export const authenticate = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const token = authHeader.substring(7);
        const decoded = jwtService.verifyAccessToken(token);
        const user = await User.findById(decoded.userId);

        if (!user || !user.verified) {
            return res.status(401).json({ error: 'User not found or not verified' });
        }

        req.user = user;
        next();
    } catch (error: any) {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
};

export const authorize = (...roles: UserRole[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        next();
    };
};
