# Phase 8: Admin Panel

## Overview

The EventHub platform now includes a comprehensive admin panel system that enables platform administrators to manage users, vendors, reviews, bookings, subscriptions, and monitor platform analytics. The system implements a three-tier permission hierarchy to ensure secure and granular access control.

---

## Admin Permission System

### Permission Hierarchy

The admin system uses three permission levels with hierarchical access:

| Permission | Level | Access |
|------------|-------|--------|
| **SUPER_ADMIN** | 3 | Full platform access including user deletion and subscription modification |
| **MODERATOR** | 2 | User/vendor management, review moderation, booking management |
| **ANALYST** | 1 | Read-only access to analytics and reports |

**Hierarchy Rule**: Higher permission levels inherit all lower-level permissions.
- SUPER_ADMIN can access MODERATOR and ANALYST features
- MODERATOR can access ANALYST features

### Setting Admin Permissions

Admin permissions are assigned via the `adminPermission` field in the User model. Only users with `role: 'admin'` can access admin endpoints.

**Example**: Manually set admin permission in MongoDB:
```javascript
db.users.updateOne(
  { phone: "+919876543210" },
  { $set: { adminPermission: "super_admin" } }
)
```

---

## API Endpoints

### Base URL
```
/api/admin
```

All admin endpoints require:
1. Authentication (`Bearer token`)
2. Admin role (`role: 'admin'`)
3. Appropriate admin permission level

---

## Analytics Endpoints

**Permission Required**: ANALYST (or higher)

### Get Dashboard Statistics

```http
GET /api/admin/analytics/dashboard
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "data": {
    "totalUsers": 1250,
    "totalVendors": 180,
    "totalBookings": 3420,
    "totalRevenue": 5680000,
    "activeSubscriptions": 165,
    "pendingKYC": 12,
    "flaggedReviews": 8,
    "todayBookings": 45,
    "todayRevenue": 125000
  }
}
```

### Get Revenue Analytics

```http
GET /api/admin/analytics/revenue?startDate=2025-01-01&endDate=2025-12-31
Authorization: Bearer <token>
```

**Query Parameters**:
- `startDate` (optional): Start date for analytics (ISO 8601)
- `endDate` (optional): End date for analytics (ISO 8601)

**Response**:
```json
{
  "success": true,
  "data": {
    "totalRevenue": 5680000,
    "subscriptionRevenue": 1800000,
    "bookingRevenue": 3880000,
    "monthlyTrend": [
      { "month": "2025-01", "revenue": 450000, "bookings": 285 },
      { "month": "2025-02", "revenue": 520000, "bookings": 312 }
    ],
    "topVendors": [
      { "vendorId": "...", "businessName": "Elite Events", "revenue": 280000 }
    ]
  }
}
```

### Get User Growth Metrics

```http
GET /api/admin/analytics/users?period=month
Authorization: Bearer <token>
```

**Query Parameters**:
- `period` (optional): `week`, `month`, or `year` (default: `month`)

### Get Booking Statistics

```http
GET /api/admin/analytics/bookings?period=month
Authorization: Bearer <token>
```

**Query Parameters**:
- `period` (optional): `week`, `month`, or `year` (default: `month`)

---

## User Management

**Permission Required**: MODERATOR (or higher)

### Get All Users

```http
GET /api/admin/users?role=customer&isActive=true&page=1&limit=20
Authorization: Bearer <token>
```

**Query Parameters**:
- `role` (optional): Filter by role (`customer`, `vendor`, `admin`)
- `isActive` (optional): Filter by active status (`true`, `false`)
- `verified` (optional): Filter by verification status (`true`, `false`)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response**:
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1250,
    "pages": 63
  }
}
```

### Get User Details

```http
GET /api/admin/users/:id
Authorization: Bearer <token>
```

**Response**: Includes user info, vendor profile (if applicable), subscription, and booking statistics.

### Ban User

```http
PUT /api/admin/users/:id/ban
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Violation of terms of service - fraudulent activity"
}
```

**Response**:
```json
{
  "success": true,
  "message": "User banned successfully",
  "data": {
    "user": {...},
    "reason": "Violation of terms of service - fraudulent activity",
    "bannedAt": "2025-12-17T18:22:43.000Z"
  }
}
```

**Note**: Banned users cannot login. Sets `isActive: false`.

### Unban User

```http
PUT /api/admin/users/:id/unban
Authorization: Bearer <token>
```

### Delete User (SUPER_ADMIN Only)

```http
DELETE /api/admin/users/:id
Authorization: Bearer <token>
```

**Warning**: Permanently deletes user and associated data. Cannot be undone.

---

## Vendor Management

**Permission Required**: MODERATOR (or higher)

### Get All Vendors

```http
GET /api/admin/vendors?kycStatus=pending&page=1&limit=20
Authorization: Bearer <token>
```

**Query Parameters**:
- `kycStatus` (optional): Filter by KYC status (`pending`, `approved`, `rejected`)
- `kycVerified` (optional): Filter by verification (`true`, `false`)
- `city` (optional): Filter by city
- `page` (optional): Page number
- `limit` (optional): Items per page

### Get Vendor Details

```http
GET /api/admin/vendors/:id
Authorization: Bearer <token>
```

**Response**: Includes vendor profile, user info, subscription, booking stats, and review stats.

### Approve Vendor KYC

```http
PUT /api/admin/vendors/:id/kyc/approve
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "message": "Vendor KYC approved successfully",
  "data": {...}
}
```

**Effect**: Sets `kycStatus: 'approved'`. Vendor can now receive bookings.

### Reject Vendor KYC

```http
PUT /api/admin/vendors/:id/kyc/reject
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Invalid GSTIN - does not match business name"
}
```

**Effect**: Sets `kycStatus: 'rejected'`. Vendor must resubmit documents.

### Suspend Vendor

```http
PUT /api/admin/vendors/:id/suspend
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Multiple customer complaints - under investigation"
}
```

**Effect**: Sets user `isActive: false`. Vendor cannot login or receive new bookings.

### Activate Vendor

```http
PUT /api/admin/vendors/:id/activate
Authorization: Bearer <token>
```

**Effect**: Reactivates suspended vendor account.

---

## Review Moderation

**Permission Required**: MODERATOR (or higher)

### Get Flagged Reviews

```http
GET /api/admin/reviews/flagged?page=1&limit=20
Authorization: Bearer <token>
```

**Response**: Returns reviews where `flagged: true`.

### Approve Review

```http
PUT /api/admin/reviews/:id/approve
Authorization: Bearer <token>
```

**Effect**: Sets `flagged: false`. Review becomes visible.

### Reject Review

```http
PUT /api/admin/reviews/:id/reject
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Contains inappropriate language"
}
```

**Effect**: Keeps `flagged: true`. Review remains hidden.

### Delete Review

```http
DELETE /api/admin/reviews/:id
Authorization: Bearer <token>
```

**Warning**: Permanently deletes review. Cannot be undone.

---

## Booking Management

**Permission Required**: MODERATOR (or higher)

### Get All Bookings

```http
GET /api/admin/bookings?status=confirmed&startDate=2025-01-01&page=1
Authorization: Bearer <token>
```

**Query Parameters**:
- `status` (optional): Filter by status (`pending`, `confirmed`, `completed`, `cancelled`)
- `startDate` (optional): Filter bookings created after this date
- `endDate` (optional): Filter bookings created before this date
- `page`, `limit`: Pagination

### Get Booking Details

```http
GET /api/admin/bookings/:id
Authorization: Bearer <token>
```

### Cancel Booking (Admin-Initiated)

```http
PUT /api/admin/bookings/:id/cancel
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Vendor unavailable - force majeure event"
}
```

**Effect**: Sets booking status to `cancelled`. May trigger refund process.

---

## Subscription Management

**Permission Required**: SUPER_ADMIN only

### Get All Subscriptions

```http
GET /api/admin/subscriptions?tier=pro&status=active&page=1
Authorization: Bearer <token>
```

**Query Parameters**:
- `tier` (optional): Filter by tier (`basic`, `pro`, `ultra_pro`)
- `status` (optional): Filter by status (`active`, `expired`, `cancelled`)
- `page`, `limit`: Pagination

### Modify Subscription

```http
PUT /api/admin/subscriptions/:id/modify
Authorization: Bearer <token>
Content-Type: application/json

{
  "newTier": "ultra_pro",
  "reason": "Promotional upgrade for top-performing vendor"
}
```

**Valid Tiers**: `basic`, `pro`, `ultra_pro`

**Effect**: 
- Changes subscription tier and features
- Updates vendor profile cache
- Does not charge vendor (admin override)

---

## Audit Logs

**Permission Required**: SUPER_ADMIN only

### Get Audit Logs

```http
GET /api/admin/logs?action=user_ban&startDate=2025-12-01&page=1&limit=50
Authorization: Bearer <token>
```

**Query Parameters**:
- `action` (optional): Filter by action type
- `adminId` (optional): Filter by admin who performed action
- `targetType` (optional): Filter by target type (`user`, `vendor`, `review`, etc.)
- `startDate`, `endDate` (optional): Date range filter
- `page`, `limit`: Pagination (default limit: 50)

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "adminId": { "name": "John Admin", "phone": "+919876543210" },
      "adminName": "John Admin",
      "action": "user_ban",
      "targetType": "user",
      "targetId": "...",
      "details": {
        "method": "PUT",
        "path": "/api/admin/users/123/ban",
        "body": { "reason": "Fraudulent activity" },
        "ip": "192.168.1.1"
      },
      "timestamp": "2025-12-17T18:22:43.000Z"
    }
  ],
  "pagination": {...}
}
```

### Get Logs for Specific Admin

```http
GET /api/admin/logs/:adminId?page=1&limit=50
Authorization: Bearer <token>
```

**Response**: All actions performed by the specified admin.

---

## Admin Actions Logged

All the following actions are automatically logged to the audit trail:

| Action | Description |
|--------|-------------|
| `user_ban` | User account banned |
| `user_unban` | User account unbanned |
| `user_delete` | User permanently deleted |
| `vendor_kyc_approve` | Vendor KYC approved |
| `vendor_kyc_reject` | Vendor KYC rejected |
| `vendor_suspend` | Vendor account suspended |
| `vendor_activate` | Vendor account activated |
| `review_approve` | Flagged review approved |
| `review_reject` | Review rejected |
| `review_delete` | Review permanently deleted |
| `booking_cancel` | Booking cancelled by admin |
| `subscription_modify` | Subscription tier modified |

---

## Error Handling

### Common Error Responses

#### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required"
}
```

#### 403 Forbidden - No Admin Role
```json
{
  "success": false,
  "message": "Admin access required"
}
```

#### 403 Forbidden - Insufficient Permission
```json
{
  "success": false,
  "message": "Insufficient permissions. super_admin access required.",
  "currentPermission": "moderator",
  "requiredPermission": "super_admin"
}
```

#### 404 Not Found
```json
{
  "success": false,
  "message": "User not found"
}
```

#### 400 Bad Request
```json
{
  "success": false,
  "message": "Reason is required for banning a user"
}
```

---

## Security Features

### 1. Permission Hierarchy
- Automatic permission level validation
- Higher levels inherit lower-level access
- Granular control over sensitive operations

### 2. Audit Logging
- All admin actions automatically logged
- Includes admin details, target, timestamp, and request metadata
- Sensitive fields (passwords, tokens) automatically redacted
- Non-blocking logging (doesn't fail requests)

### 3. Role Validation
- Double-check: Must have admin role AND admin permission
- Prevents unauthorized access even with valid JWT

### 4. Action Restrictions
- User deletion: SUPER_ADMIN only
- Subscription modification: SUPER_ADMIN only
- Cannot ban/delete other admin users
- Cannot modify own permissions (requires another admin)

---

## Integration Guide

### Frontend Integration

#### 1. Check Admin Permission Before Rendering UI

```javascript
const user = await fetch('/api/auth/me', {
  headers: { 'Authorization': `Bearer ${token}` }
}).then(r => r.json());

if (user.role === 'admin') {
  const permission = user.adminPermission;
  
  // Show analytics to all admins
  if (permission) {
    showAnalyticsDashboard();
  }
  
  // Show moderation tools to MODERATOR+
  if (permission === 'moderator' || permission === 'super_admin') {
    showModerationTools();
  }
  
  // Show system settings to SUPER_ADMIN only
  if (permission === 'super_admin') {
    showSystemSettings();
  }
}
```

#### 2. Handle Permission Errors Gracefully

```javascript
try {
  const response = await fetch('/api/admin/users/123', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  if (response.status === 403) {
    const error = await response.json();
    showNotification(`Access Denied: ${error.message}`, 'error');
  }
} catch (error) {
  console.error('Admin API error:', error);
}
```

#### 3. Implement Confirmation for Destructive Actions

```javascript
const deleteUser = async (userId) => {
  const confirmed = await showConfirmDialog(
    'Delete User',
    'This action cannot be undone. Are you sure?',
    'destructive'
  );
  
  if (confirmed) {
    await fetch(`/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
  }
};
```

---

## Best Practices

### 1. Always Provide Reasons
When performing moderation actions (ban, reject, suspend), always include a clear reason:
- Helps with transparency
- Logged in audit trail
- Can be shown to affected users

### 2. Review Audit Logs Regularly
- Monitor for unusual patterns
- Track admin activity
- Identify potential security issues

### 3. Use Appropriate Permission Levels
- Don't give SUPER_ADMIN to everyone
- ANALYST for reporting/analytics team
- MODERATOR for customer support
- SUPER_ADMIN for platform administrators only

### 4. Pagination for Large Datasets
- Always use pagination for list endpoints
- Keep limit reasonable (20-50 items)
- Reduces server load and improves UX

---

## Testing Checklist

### Authentication & Permissions
- [ ] Admin with no `adminPermission` cannot access any endpoint
- [ ] ANALYST can access analytics but not moderation
- [ ] MODERATOR can access moderation but not SUPER_ADMIN features
- [ ] SUPER_ADMIN can access all features

### User Management
- [ ] Ban user successfully
- [ ] Banned user cannot login
- [ ] Unban user successfully
- [ ] Delete user (SUPER_ADMIN only)
- [ ] Cannot ban admin users

### Vendor Management
- [ ] Approve pending KYC
- [ ] Reject KYC with reason
- [ ] Suspend vendor
- [ ] Activate suspended vendor
- [ ] View vendor details with stats

### Review Moderation
- [ ] Get flagged reviews
- [ ] Approve flagged review
- [ ] Reject review with reason
- [ ] Delete review permanently

### Booking Management
- [ ] List bookings with filters
- [ ] View booking details
- [ ] Cancel booking with reason

### Subscription Management
- [ ] List subscriptions
- [ ] Modify subscription tier (SUPER_ADMIN only)
- [ ] Verify features update correctly

### Audit Logging
- [ ] All actions are logged
- [ ] Logs contain correct details
- [ ] Filter logs by action type
- [ ] Filter logs by date range
- [ ] View logs for specific admin

---

## Troubleshooting

### Issue: "No admin permissions assigned"
**Solution**: Manually set `adminPermission` field in MongoDB for the admin user.

### Issue: "Insufficient permissions"
**Solution**: Verify the user has the required permission level for the endpoint.

### Issue: Audit logs not appearing
**Solution**: Check server logs for errors. Audit logging is non-blocking but errors are logged to console.

### Issue: Cannot access admin endpoints
**Solution**: 
1. Verify JWT token is valid
2. Verify user has `role: 'admin'`
3. Verify user has `adminPermission` set
4. Check `x-app-type` header is set to `admin-dashboard`

---

## Future Enhancements

1. **Bulk Operations**
   - Bulk user ban/unban
   - Bulk review moderation
   - CSV export for reports

2. **Advanced Analytics**
   - Real-time dashboard updates
   - Custom date range reports
   - Revenue forecasting

3. **Notification System**
   - Email notifications for critical actions
   - Slack/Discord integration
   - Alert system for anomalies

4. **Role Management UI**
   - Create/edit admin roles
   - Assign permissions via dashboard
   - Permission templates

5. **Activity Timeline**
   - Visual timeline of admin actions
   - Filter by admin, action type, date
   - Export audit reports

---

**Last Updated**: December 17, 2025  
**Version**: 1.0.0  
**Status**: ✅ Complete
