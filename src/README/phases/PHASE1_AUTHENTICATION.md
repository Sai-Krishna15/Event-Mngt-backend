# Phase 1: Authentication

## Overview

Phase 1 implements a complete OTP-based authentication system with role-based access control supporting three user types: Customer, Vendor, and Admin.

---

## Features Implemented

✅ OTP generation and verification  
✅ JWT access and refresh tokens  
✅ Role-based authentication (Customer, Vendor, Admin)  
✅ Protected routes with middleware  
✅ Token refresh mechanism  

---

## Models

### User Model
Located: `src/models/User.model.ts`

**Fields:**
- `phone` - Unique phone number
- `role` - UserRole enum (customer, vendor, admin)
- `verified` - Boolean flag
- `otp` - Current OTP
- `otpExpiry` - OTP expiration time
- `refreshTokens` - Array of active refresh tokens

---

## API Endpoints

### Send OTP
```http
POST /api/auth/otp-send
Content-Type: application/json

{
  "phone": "9876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully"
}
```

### Verify OTP & Login
```http
POST /api/auth/otp-verify
Content-Type: application/json

{
  "phone": "9876543210",
  "otp": "123456",
  "role": "vendor"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "...",
      "phone": "9876543210",
      "role": "vendor"
    },
    "accessToken": "...",
    "refreshToken": "..."
  }
}
```

### Get Current User
```http
GET /api/auth/me
Authorization: Bearer {accessToken}
```

### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "..."
}
```

---

## Services

### OTP Service
Located: `src/services/OTP.service.ts`

- `generateOTP()` - Generate 6-digit OTP
- `verifyOTP()` - Verify OTP validity

### JWT Service
Located: `src/services/JWT.service.ts`

- `generateAccessToken()` - Create access token (15min)
- `generateRefreshToken()` - Create refresh token (7 days)
- `verifyAccessToken()` - Validate access token
- `verifyRefreshToken()` - Validate refresh token

---

## Middleware

### Authentication Middleware
Located: `src/middleware/auth.middleware.ts`

**Functions:**
- `authenticate` - Verify JWT token
- `authorize(...roles)` - Check user role

**Usage:**
```typescript
router.get('/vendor/profile', 
  authenticate, 
  authorize(UserRole.VENDOR), 
  getProfile
);
```

---

## Testing

Use Postman collection: `Phase 1: Authentication` folder

**Test Flow:**
1. Send OTP to phone number
2. Check console for OTP (in development)
3. Verify OTP with role
4. Use returned token for protected endpoints

---

## Security Features

- OTP expires after 5 minutes
- Access tokens expire after 15 minutes
- Refresh tokens expire after 7 days
- Passwords/OTPs are not stored in plain text
- Rate limiting on OTP endpoints
- CORS protection
- Helmet security headers
