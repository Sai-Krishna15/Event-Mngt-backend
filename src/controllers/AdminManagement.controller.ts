import { Request, Response } from 'express';
import { Admin } from '../models/Admin.model';
import { AuditLog } from '../models/AuditLog.model';

export class AdminManagementController {
    // Get all admins (Super Admin only)
    static async getAllAdmins(req: Request, res: Response) {
        try {
            const admins = await Admin.find()
                .select('-loginAttempts -blockedUntil')
                .populate('createdBy', 'name email')
                .sort({ createdAt: -1 });

            const count = admins.length;
            const superAdminCount = admins.filter(a => a.role === 'super_admin').length;
            const adminCount = admins.filter(a => a.role === 'admin').length;
            const subAdminCount = admins.filter(a => a.role === 'sub_admin').length;

            res.status(200).json({
                admins,
                stats: {
                    total: count,
                    superAdmins: superAdminCount,
                    admins: adminCount,
                    subAdmins: subAdminCount,
                },
            });
        } catch (error: any) {
            console.error('Get all admins error:', error);
            res.status(500).json({ error: error.message || 'Failed to get admins' });
        }
    }

    // Create new admin/sub-admin (Super Admin only)
    static async createAdmin(req: Request, res: Response) {
        try {
            const { name, phone, email, role, permissions } = req.body;
            const creatorId = (req as any).admin.id;
            const creator = await Admin.findById(creatorId);

            // Validation
            if (!name || !phone || !email || !role) {
                return res.status(400).json({ error: 'Name, phone, email, and role are required' });
            }

            if (!['admin', 'sub_admin'].includes(role)) {
                return res.status(400).json({ error: 'Can only create admin or sub_admin roles' });
            }

            // Check if phone or email already exists
            const existingAdmin = await Admin.findOne({
                $or: [{ phone }, { email }],
            });

            if (existingAdmin) {
                return res.status(409).json({ error: 'Admin with this phone or email already exists' });
            }

            // Create admin
            const newAdmin = await Admin.create({
                name,
                phone,
                email,
                role,
                permissions: permissions || {}, // Use provided permissions or empty
                isActive: true,
                createdBy: creatorId,
            });

            // Log the action
            await AuditLog.create({
                adminId: creatorId,
                adminEmail: creator?.email || 'unknown',
                adminName: creator?.name || 'unknown',
                adminRole: creator?.role || 'unknown',
                action: 'Create Admin',
                resourceType: 'admin',
                resourceId: newAdmin._id.toString(),
                newState: {
                    name: newAdmin.name,
                    email: newAdmin.email,
                    phone: newAdmin.phone,
                    role: newAdmin.role,
                },
                ipAddress: req.ip || 'unknown',
                userAgent: req.headers['user-agent'] || 'unknown',
                status: 'success',
                timestamp: new Date(),
            });

            res.status(201).json({
                message: 'Admin created successfully',
                admin: newAdmin,
            });
        } catch (error: any) {
            console.error('Create admin error:', error);
            res.status(500).json({ error: error.message || 'Failed to create admin' });
        }
    }

    // Update admin permissions (Super Admin only)
    static async updateAdmin(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name, email, role, permissions, isActive } = req.body;
            const updaterId = (req as any).admin.id;
            const updater = await Admin.findById(updaterId);

            const admin = await Admin.findById(id);

            if (!admin) {
                return res.status(404).json({ error: 'Admin not found' });
            }

            // Prevent changing Super Admin
            if (admin.role === 'super_admin') {
                return res.status(403).json({ error: 'Cannot modify Super Admin accounts' });
            }

            // Capture before state
            const beforeState = {
                name: admin.name,
                email: admin.email,
                role: admin.role,
                permissions: admin.permissions,
                isActive: admin.isActive,
            };

            // Update fields
            if (name) admin.name = name;
            if (email) admin.email = email;
            if (role && ['admin', 'sub_admin'].includes(role)) admin.role = role;
            if (permissions) admin.permissions = permissions;
            if (typeof isActive === 'boolean') admin.isActive = isActive;

            await admin.save();

            // Capture after state
            const afterState = {
                name: admin.name,
                email: admin.email,
                role: admin.role,
                permissions: admin.permissions,
                isActive: admin.isActive,
            };

            // Calculate changes
            const changes: any = {};
            Object.keys(beforeState).forEach(key => {
                if (JSON.stringify((beforeState as any)[key]) !== JSON.stringify((afterState as any)[key])) {
                    changes[key] = {
                        old: (beforeState as any)[key],
                        new: (afterState as any)[key],
                    };
                }
            });

            // Log the action
            await AuditLog.create({
                adminId: updaterId,
                adminEmail: updater?.email || 'unknown',
                adminName: updater?.name || 'unknown',
                adminRole: updater?.role || 'unknown',
                action: 'Update Admin',
                resourceType: 'admin',
                resourceId: admin._id.toString(),
                previousState: beforeState,
                newState: afterState,
                changes,
                ipAddress: req.ip || 'unknown',
                userAgent: req.headers['user-agent'] || 'unknown',
                status: 'success',
                timestamp: new Date(),
            });

            res.status(200).json({
                message: 'Admin updated successfully',
                admin,
            });
        } catch (error: any) {
            console.error('Update admin error:', error);
            res.status(500).json({ error: error.message || 'Failed to update admin' });
        }
    }

    // Delete admin (Super Admin only)
    static async deleteAdmin(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const deleterId = (req as any).admin.id;
            const deleter = await Admin.findById(deleterId);

            const admin = await Admin.findById(id);

            if (!admin) {
                return res.status(404).json({ error: 'Admin not found' });
            }

            // Prevent deleting Super Admin
            if (admin.role === 'super_admin') {
                return res.status(403).json({ error: 'Cannot delete Super Admin accounts' });
            }

            const deletedData = {
                name: admin.name,
                email: admin.email,
                phone: admin.phone,
                role: admin.role,
            };

            await Admin.findByIdAndDelete(id);

            // Log the action
            await AuditLog.create({
                adminId: deleterId,
                adminEmail: deleter?.email || 'unknown',
                adminName: deleter?.name || 'unknown',
                adminRole: deleter?.role || 'unknown',
                action: 'Delete Admin',
                resourceType: 'admin',
                resourceId: id,
                previousState: deletedData,
                ipAddress: req.ip || 'unknown',
                userAgent: req.headers['user-agent'] || 'unknown',
                status: 'success',
                timestamp: new Date(),
            });

            res.status(200).json({ message: 'Admin deleted successfully' });
        } catch (error: any) {
            console.error('Delete admin error:', error);
            res.status(500).json({ error: error.message || 'Failed to delete admin' });
        }
    }
}
