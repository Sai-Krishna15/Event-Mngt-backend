import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import { AdminPermission, UserRole } from '../models/User.model';
import { AdminLog, AdminAction } from '../models/AdminLog.model';

/**
 * Permission hierarchy levels
 * SUPER_ADMIN (3) > MODERATOR (2) > ANALYST (1)
 */
const PERMISSION_LEVELS: Record<AdminPermission, number> = {
    [AdminPermission.SUPER_ADMIN]: 3,
    [AdminPermission.MODERATOR]: 2,
    [AdminPermission.ANALYST]: 1,
};

/**
 * Middleware to check if user has required admin permission level
 * @param requiredPermission - Minimum permission level required
 */
export const checkAdminPermission = (requiredPermission: AdminPermission) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
            // Check if user is authenticated
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required',
                });
            }

            // Check if user has admin role
            if (req.user.role !== UserRole.ADMIN) {
                return res.status(403).json({
                    success: false,
                    message: 'Admin access required',
                });
            }

            // Check if admin has permission assigned
            if (!req.user.adminPermission) {
                return res.status(403).json({
                    success: false,
                    message: 'No admin permissions assigned. Please contact super admin.',
                });
            }

            // Check permission level
            const userPermissionLevel = PERMISSION_LEVELS[req.user.adminPermission];
            const requiredPermissionLevel = PERMISSION_LEVELS[requiredPermission];

            if (userPermissionLevel < requiredPermissionLevel) {
                return res.status(403).json({
                    success: false,
                    message: `Insufficient permissions. ${requiredPermission} access required.`,
                    currentPermission: req.user.adminPermission,
                    requiredPermission,
                });
            }

            next();
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: 'Error checking admin permissions',
                error: error.message,
            });
        }
    };
};

/**
 * Middleware to log admin actions to audit trail
 * @param action - The admin action being performed
 */
export const auditLog = (action: AdminAction) => {
    return async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
            // Store original json method
            const originalJson = res.json.bind(res);

            // Override json method to log after successful response
            res.json = function (body: any) {
                // Only log if operation was successful (2xx status code)
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    // Extract target information from request
                    const targetId = req.params.id || req.body.targetId || null;
                    const targetType = determineTargetType(action);

                    // Create audit log entry (fire and forget - don't block response)
                    AdminLog.create({
                        adminId: req.user._id,
                        adminName: req.user.name || req.user.phone,
                        action,
                        targetType,
                        targetId,
                        details: {
                            method: req.method,
                            path: req.path,
                            body: sanitizeBody(req.body),
                            params: req.params,
                            query: req.query,
                            ip: req.ip,
                            userAgent: req.headers['user-agent'],
                        },
                        timestamp: new Date(),
                    }).catch((error) => {
                        // Log error but don't fail the request
                        console.error('Failed to create audit log:', error);
                    });
                }

                // Call original json method
                return originalJson(body);
            };

            next();
        } catch (error: any) {
            // Don't fail the request if audit logging fails
            console.error('Audit logging middleware error:', error);
            next();
        }
    };
};

/**
 * Determine target type based on admin action
 */
function determineTargetType(action: AdminAction): string {
    const actionMap: Record<string, string> = {
        [AdminAction.USER_BAN]: 'user',
        [AdminAction.USER_UNBAN]: 'user',
        [AdminAction.USER_DELETE]: 'user',
        [AdminAction.VENDOR_KYC_APPROVE]: 'vendor',
        [AdminAction.VENDOR_KYC_REJECT]: 'vendor',
        [AdminAction.VENDOR_SUSPEND]: 'vendor',
        [AdminAction.VENDOR_ACTIVATE]: 'vendor',
        [AdminAction.REVIEW_APPROVE]: 'review',
        [AdminAction.REVIEW_REJECT]: 'review',
        [AdminAction.REVIEW_DELETE]: 'review',
        [AdminAction.BOOKING_CANCEL]: 'booking',
        [AdminAction.SUBSCRIPTION_MODIFY]: 'subscription',
    };

    return actionMap[action] || 'unknown';
}

/**
 * Sanitize request body to remove sensitive information from logs
 */
function sanitizeBody(body: any): any {
    if (!body || typeof body !== 'object') {
        return body;
    }

    const sanitized = { ...body };
    const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'creditCard'];

    for (const field of sensitiveFields) {
        if (sanitized[field]) {
            sanitized[field] = '[REDACTED]';
        }
    }

    return sanitized;
}
