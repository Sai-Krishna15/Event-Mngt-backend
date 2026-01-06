# API Testing Guide

## Overview

This guide provides step-by-step instructions for testing the EventHub API using Postman collections.

---

## 📥 Setup

### 1. Import Postman Collections

Import collections from `backend/src/README/postman/`:

**Option A: Complete Collection**
- Import `EventHub_API.postman_collection.json`
- Contains all phases in one collection

**Option B: Phase-Specific Collections**
- Import `Phase1_Authentication.postman_collection.json`
- Import `Phase3_Vendor_APIs.postman_collection.json`
- Test specific phases independently

### 2. Create Environment

In Postman, create a new environment with these variables:

| Variable | Value | Description |
|----------|-------|-------------|
| `base_url` | `http://localhost:5000/api` | API base URL |
| `vendor_phone` | `9999999999` | Vendor test phone |
| `otp` | `123456` | Development OTP |

---

## 🧪 Testing Workflow

### Phase 1: Authentication

#### Step 1: Health Check
```
GET {{base_url}}/health
```
**Expected**: Status 200, API running message

#### Step 2: Send OTP
```
POST {{base_url}}/auth/otp-send
Body: { "phone": "9999999999" }
```
**Expected**: 
- Status 200
- Success message
- Check console for OTP (development mode)

**Console Output:**
```
╔════════════════════════════════╗
║  OTP for 9999999999: 123456  ║
╚════════════════════════════════╝
```

#### Step 3: Verify OTP (Vendor)
```
POST {{base_url}}/auth/otp-verify
Body: {
  "phone": "9999999999",
  "otp": "123456",
  "role": "vendor"
}
```
**Expected**:
- Status 200
- User object with role "vendor"
- `accessToken` and `refreshToken`
- **Auto-saved**: `vendor_token`, `vendor_refresh`, `vendor_id`

#### Step 4: Get Current User
```
GET {{base_url}}/auth/me
Authorization: Bearer {{vendor_token}}
```
**Expected**: User profile with vendor role

#### Step 5: Refresh Token
```
POST {{base_url}}/auth/refresh
Body: { "refreshToken": "{{vendor_refresh}}" }
```
**Expected**: New access token (auto-saved)

---

### Phase 3: Vendor APIs

**Prerequisites**: Complete Phase 1 authentication first to get `vendor_token`

#### Vendor Profile

**1. Create Vendor Profile**
```
POST {{base_url}}/vendor/profile
Authorization: Bearer {{vendor_token}}
Body: {
  "businessName": "Elite Events & Catering",
  "gstin": "29ABCDE1234F1Z5",
  "pan": "ABCDE1234F",
  "bankDetails": {
    "accountNumber": "1234567890",
    "ifscCode": "HDFC0001234",
    "accountHolderName": "Elite Events Pvt Ltd",
    "bankName": "HDFC Bank"
  },
  "address": {
    "street": "123 MG Road",
    "city": "Bangalore",
    "state": "Karnataka",
    "pincode": "560001"
  },
  "contactEmail": "contact@eliteevents.com"
}
```
**Expected**:
- Status 201 (created) or 200 (updated)
- Vendor profile object
- **Auto-saved**: `vendor_profile_id`

**2. Get My Profile**
```
GET {{base_url}}/vendor/profile
Authorization: Bearer {{vendor_token}}
```
**Expected**: Full vendor profile with bank details

**3. Get Profile By ID (Public)**
```
GET {{base_url}}/vendor/profile/{{vendor_profile_id}}
```
**Expected**: Public profile info (no sensitive data)

---

#### Services

**1. Create Service**
```
POST {{base_url}}/vendor/services
Authorization: Bearer {{vendor_token}}
Body: {
  "category": "hall",
  "name": "Grand Ballroom - 500 Capacity",
  "description": "Luxurious ballroom perfect for weddings",
  "priceType": "fixed",
  "basePrice": 150000,
  "capacity": 500,
  "city": "Bangalore",
  "photos": ["https://example.com/hall1.jpg"],
  "packageDetails": {
    "includes": ["AC", "Sound System", "Lighting"],
    "duration": "8 hours"
  }
}
```
**Expected**:
- Status 201
- Service object
- **Auto-saved**: `service_id`

**2. Get My Services**
```
GET {{base_url}}/vendor/services
Authorization: Bearer {{vendor_token}}
```
**Expected**: Array of vendor's services

**3. Get Service By ID**
```
GET {{base_url}}/vendor/services/{{service_id}}
```
**Expected**: Service details with vendor info

**4. Update Service**
```
PUT {{base_url}}/vendor/services/{{service_id}}
Authorization: Bearer {{vendor_token}}
Body: {
  "basePrice": 175000,
  "description": "Updated description"
}
```
**Expected**: Updated service object

**5. Delete Service**
```
DELETE {{base_url}}/vendor/services/{{service_id}}
Authorization: Bearer {{vendor_token}}
```
**Expected**: Success message, service soft-deleted

---

#### Availability

**1. Set Availability**
```
POST {{base_url}}/vendor/availability
Authorization: Bearer {{vendor_token}}
Body: {
  "serviceId": "{{service_id}}",
  "date": "2025-01-15",
  "isFullDayService": true,
  "slots": [
    {
      "startTime": "09:00",
      "endTime": "17:00",
      "status": "available"
    }
  ]
}
```
**Expected**: Availability object created

**2. Bulk Set Availability**
```
POST {{base_url}}/vendor/availability/bulk
Authorization: Bearer {{vendor_token}}
Body: {
  "serviceId": "{{service_id}}",
  "dates": ["2025-01-20", "2025-01-21", "2025-01-22"],
  "isFullDayService": true,
  "slots": []
}
```
**Expected**: Array of results for each date

**3. Get Availability (Single Date)**
```
GET {{base_url}}/vendor/availability/{{service_id}}?date=2025-01-15
```
**Expected**: Availability for specific date

**4. Get Availability (Date Range)**
```
GET {{base_url}}/vendor/availability/{{service_id}}?startDate=2025-01-15&endDate=2025-01-31
```
**Expected**: Array of availability objects

---

## 🔍 Common Testing Scenarios

### Scenario 1: Complete Vendor Onboarding
1. Send OTP → Verify OTP (vendor)
2. Create vendor profile
3. Create first service
4. Set availability for next 7 days

### Scenario 2: Service Management
1. Authenticate as vendor
2. Get all services
3. Update service price
4. Set availability
5. Query availability

### Scenario 3: Error Testing
1. Try accessing vendor endpoints without token → 401
2. Try accessing vendor endpoints with customer token → 403
3. Try creating service without profile → 404
4. Try updating another vendor's service → 403

---

## ✅ Test Checklist

### Phase 1: Authentication
- [ ] Health check works
- [ ] OTP sent successfully
- [ ] OTP verified for customer role
- [ ] OTP verified for vendor role
- [ ] OTP verified for admin role
- [ ] Get current user works
- [ ] Token refresh works

### Phase 3: Vendor APIs
- [ ] Create vendor profile
- [ ] Get own profile
- [ ] Get profile by ID (public)
- [ ] Create service
- [ ] Get all services
- [ ] Get service by ID
- [ ] Update service
- [ ] Delete service
- [ ] Set availability
- [ ] Bulk set availability
- [ ] Get availability by date
- [ ] Get availability by range

---

## 🐛 Troubleshooting

### Token Not Auto-Saved
- Check Postman test scripts in request
- Verify environment is selected
- Manually copy token to environment

### 401 Unauthorized
- Token expired (15 min lifetime)
- Use refresh token endpoint
- Re-authenticate if needed

### 403 Forbidden
- Wrong role (e.g., customer accessing vendor endpoints)
- Verify role in token
- Re-authenticate with correct role

### 404 Not Found
- Create vendor profile before creating services
- Verify IDs are correct
- Check if resource exists

### 500 Server Error
- Check server logs
- Verify MongoDB is running
- Check request body format

---

## 📊 Test Results

After testing, you should have:
- ✅ Valid vendor token
- ✅ Created vendor profile
- ✅ Created at least one service
- ✅ Set availability for the service
- ✅ All endpoints returning expected responses

---

## 🔗 Related Documentation

- [Phase 1 Documentation](./phases/PHASE1_AUTHENTICATION.md)
- [Phase 3 Documentation](./phases/PHASE3_VENDOR_APIS.md)
- [Quick Start Guide](./QUICK_START.md)
