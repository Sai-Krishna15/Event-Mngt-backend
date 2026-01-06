# 🧪 EventHub Backend - Testing Guide

## Current Status
✅ **Server Running**: http://localhost:5000  
✅ **MongoDB**: Connected  
✅ **Health Check**: Working  
✅ **OTP System**: Operational  

---

## Quick Test Results

### 1. ✅ Health Check
```json
{
  "success": true,
  "message": "EventHub API is running",
  "timestamp": "2025-12-09T..."
}
```

### 2. ✅ Send OTP
```json
{
  "success": true,
  "message": "OTP sent successfully"
}
```

**OTP is logged in the server terminal** - look for:
```
╔════════════════════════════════╗
║  OTP for 9876543210: 123456  ║
╚════════════════════════════════╝
```

---

## Testing with Postman (Recommended)

### Setup Postman Collection

**1. Create New Collection**: "EventHub API"

**2. Add Environment Variables**:
- `base_url`: `http://localhost:5000/api`
- `phone`: `9876543210`
- `access_token`: (will be set after login)

---

### Test Flow

#### **Request 1: Health Check**
```
GET {{base_url}}/health
```

#### **Request 2: Send OTP**
```
POST {{base_url}}/auth/otp-send
Content-Type: application/json

{
  "phone": "{{phone}}"
}
```

**✅ Expected**: `"message": "OTP sent successfully"`  
**📱 Action**: Check server console for 6-digit OTP

---

#### **Request 3: Verify OTP (Customer)**
```
POST {{base_url}}/auth/otp-verify
Content-Type: application/json

{
  "phone": "{{phone}}",
  "otp": "123456",
  "role": "customer"
}
```

**✅ Expected Response**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "...",
      "phone": "9876543210",
      "role": "customer"
    },
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

**📝 Action**: Copy `accessToken` to environment variable

---

#### **Request 4: Get Current User** (Protected)
```
GET {{base_url}}/auth/me
Authorization: Bearer {{access_token}}
```

**✅ Expected**:
```json
{
  "success": true,
  "data": {
    "id": "...",
    "phone": "9876543210",
    "role": "customer",
    "verified": true
  }
}
```

---

## Testing Different Roles

### **Vendor Login**
```json
{
  "phone": "9999999999",
  "otp": "123456",
  "role": "vendor"
}
```

### **Admin Login**
```json
{
  "phone": "8888888888",
  "otp": "123456",
  "role": "admin"
}
```

---

## Testing Error Cases

### ❌ Invalid Phone Number
```json
{
  "phone": "123",
  "otp": "123456"
}
```
**Expected**: `400` - "Valid 10-digit phone number required"

### ❌ Invalid OTP
```json
{
  "phone": "9876543210",
  "otp": "000000"
}
```
**Expected**: `400` - "Invalid OTP"

### ❌ Expired OTP
Wait 5 minutes after sending OTP, then verify.  
**Expected**: `400` - "OTP expired or not found"

### ❌ No Authorization Token
```
GET /api/auth/me
(No Authorization header)
```
**Expected**: `401` - "No token provided"

### ❌ Invalid Token
```
GET /api/auth/me
Authorization: Bearer invalid_token
```
**Expected**: `401` - "Invalid or expired token"

---

## Manual Testing with curl (Windows PowerShell)

### Health Check
```powershell
Invoke-WebRequest -Uri "http://localhost:5000/api/health" | Select-Object -Expand Content
```

### Send OTP
```powershell
$body = @{phone="9876543210"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:5000/api/auth/otp-send" `
  -Method POST `
  -ContentType "application/json" `
  -Body $body | Select-Object -Expand Content
```

### Verify OTP
```powershell
$body = @{phone="9876543210"; otp="123456"; role="customer"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:5000/api/auth/otp-verify" `
  -Method POST `
  -ContentType "application/json" `
  -Body $body | Select-Object -Expand Content
```

---

## Database Verification

### Check MongoDB
```javascript
// In MongoDB shell or Compass
use eventhub

// View all users
db.users.find().pretty()

// Expected: Users with different roles
{
  "_id": ObjectId("..."),
  "phone": "9876543210",
  "role": "customer",
  "verified": true,
  "createdAt": ISODate("..."),
  "updatedAt": ISODate("...")
}
```

---

## Performance Testing

### Rate Limiting Test

**Global Rate Limit**: 100 requests/minute

Try sending 101 requests in 1 minute:
```
Expected: 429 - "Too many requests"
```

**OTP Rate Limit**: 3 requests/5 minutes

Send OTP 4 times in 5 minutes:
```
Expected on 4th request: 429 - "Too many OTP requests"
```

---

## Common Issues & Solutions

### ❌ Server won't start
**Check**: Is MongoDB running?
```bash
# Start MongoDB
mongod
```

### ❌ Connection refused
**Check**: Is backend running on port 5000?
```bash
netstat -ano | findstr :5000
```

### ❌ OTP not appearing
**Check**: Server console output (not client terminal)

---

## Production Checklist

Before deploying to production:

- [ ] Replace in-memory OTP storage with Redis
- [ ] Integrate real SMS gateway (Twilio/Firebase)
- [ ] Use MongoDB Atlas (cloud database)
- [ ] Set strong JWT secrets in environment
- [ ] Enable HTTPS
- [ ] Configure proper CORS origins
- [ ] Set up error tracking (Sentry)
- [ ] Add request logging
- [ ] Set up monitoring (health checks)

---

## Next Steps

✅ **Phase 1 Complete** - Authentication working!

**Continue with**:
1. Phase 2: Core database models (Vendor, Service, Cart, Booking)
2. Phase 3: Vendor management APIs
3. Phase 4: Service search and filtering

**Or start frontend development**:
1. Customer Mobile App (React Native)
2. Vendor Mobile App (React Native)
3. Admin Web Dashboard (Next.js)

---

**Status**: 🟢 **All systems operational**
