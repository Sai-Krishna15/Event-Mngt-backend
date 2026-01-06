# App Detection System

## Overview

The EventHub backend automatically detects which frontend app (Customer, Vendor, or Admin) is making requests and provides appropriate responses.

---

## Detection Methods

### 1. User Role Detection

The primary method is through the authenticated user's role:

```typescript
enum UserRole {
    CUSTOMER = 'customer',
    VENDOR = 'vendor',
    ADMIN = 'admin'
}
```

### 2. Custom Headers (Optional)

Frontends can send custom headers for additional context:

```http
X-App-Type: customer-mobile
X-App-Version: 1.0.0
X-Platform: ios
```

---

## Role-Based Responses

### Customer App
- Access to service browsing
- Cart management
- Booking creation
- Payment processing

### Vendor App
- Vendor profile management
- Service CRUD operations
- Availability management
- Booking management
- Payout tracking

### Admin App
- User management
- Vendor approval/rejection
- Platform analytics
- Payment oversight
- System configuration

---

## Implementation

### Middleware Usage

```typescript
import { authenticate, authorize } from './middleware/auth.middleware';
import { UserRole } from './models/User.model';

// Customer-only endpoint
router.post('/cart', 
  authenticate, 
  authorize(UserRole.CUSTOMER), 
  addToCart
);

// Vendor-only endpoint
router.post('/vendor/services', 
  authenticate, 
  authorize(UserRole.VENDOR), 
  createService
);

// Admin-only endpoint
router.get('/admin/vendors', 
  authenticate, 
  authorize(UserRole.ADMIN), 
  getAllVendors
);
```

---

## Authentication Flow

### 1. Login with Role

```http
POST /api/auth/otp-verify
{
  "phone": "9876543210",
  "otp": "123456",
  "role": "vendor"
}
```

### 2. Token Contains Role

JWT payload includes:
```json
{
  "userId": "...",
  "role": "vendor"
}
```

### 3. Middleware Validates Role

```typescript
export const authorize = (...roles: UserRole[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ 
                error: 'Insufficient permissions' 
            });
        }
        next();
    };
};
```

---

## Frontend Integration

### Customer Mobile App (React Native)

```javascript
// Login as customer
const response = await fetch('/api/auth/otp-verify', {
  method: 'POST',
  body: JSON.stringify({
    phone: '9876543210',
    otp: '123456',
    role: 'customer'
  })
});
```

### Vendor Mobile App (React Native)

```javascript
// Login as vendor
const response = await fetch('/api/auth/otp-verify', {
  method: 'POST',
  body: JSON.stringify({
    phone: '9999999999',
    otp: '123456',
    role: 'vendor'
  })
});
```

### Admin Web Dashboard (Next.js)

```javascript
// Login as admin
const response = await fetch('/api/auth/otp-verify', {
  method: 'POST',
  body: JSON.stringify({
    phone: '8888888888',
    otp: '123456',
    role: 'admin'
  })
});
```

---

## Error Handling

### Wrong Role Access

```json
{
  "success": false,
  "error": "Insufficient permissions"
}
```

### No Authentication

```json
{
  "success": false,
  "error": "No token provided"
}
```

---

## Best Practices

1. **Always specify role during login**
2. **Store token securely** (AsyncStorage/SecureStore for mobile, httpOnly cookies for web)
3. **Include token in Authorization header** for all protected requests
4. **Handle 401/403 errors** by redirecting to login
5. **Refresh tokens** before expiry

---

## Testing

Use the Postman collections in the `postman/` folder to test role-based access:
- Phase 1: Test authentication with different roles
- Phase 3: Test vendor-specific endpoints with vendor token
