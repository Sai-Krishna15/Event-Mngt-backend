import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin.model';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface AuthRequest extends Request {
    admin?: {
        id: string;
        email: string;
        role: string;
        permissions: any;
    };
}

// Verify JWT and attach admin to request
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];

        const decoded = jwt.verify(token, JWT_SECRET) as any;

        // Verify admin exists and is active
        const admin = await Admin.findById(decoded.id);

        if (!admin || !admin.isActive) {
            return res.status(401).json({ error: 'Invalid or inactive account' });
        }

        // Attach admin info to request
        (req as any).admin = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role,
            permissions: admin.permissions,
        };

        next();
    } catch (error: any) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired' });
        }
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Invalid token' });
        }
        console.error('Auth middleware error:', error);
        res.status(500).json({ error: 'Authentication failed' });
    }
};

// Require Super Admin role
export const requireSuperAdmin = (req: Request, res: Response, next: NextFunction) => {
    const admin = (req as any).admin;

    if (!admin || admin.role !== 'super_admin') {
        return res.status(403).json({ error: 'Super Admin access required' });
    }

    next();
};

// Check specific permission
export const requirePermission = (resource: string, action: 'read' | 'write' | 'edit' | 'delete') => {
    return (req: Request, res: Response, next: NextFunction) => {
        const admin = (req as any).admin;

        // Super admins have all permissions
        if (admin.role === 'super_admin') {
            return next();
        }

        // Check if admin has the required permission
        const permissions = admin.permissions;

        if (!permissions || !permissions[resource] || !permissions[resource][action]) {
            return res.status(403).json({
                error: `Permission denied. Requires ${resource}.${action} permission`
            });
        }

        next();
    };
};
