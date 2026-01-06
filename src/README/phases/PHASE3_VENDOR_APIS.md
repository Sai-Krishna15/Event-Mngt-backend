# Phase 3: Vendor APIs

## Overview

Phase 3 implements comprehensive vendor-facing APIs for profile management, service CRUD operations, and availability management.

---

## Features Implemented

✅ Vendor profile creation and management  
✅ Service CRUD operations  
✅ Availability management (single & bulk)  
✅ Ownership verification  
✅ Public endpoints for service discovery  

---

## Controllers

### 1. Vendor Controller
**File:** `src/controllers/Vendor.controller.ts`

#### Create/Update Profile
```http
POST/PUT /api/vendor/profile
Authorization: Bearer {vendorToken}
Content-Type: application/json

{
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

#### Get My Profile
```http
GET /api/vendor/profile
Authorization: Bearer {vendorToken}
```

#### Get Profile By ID (Public)
```http
GET /api/vendor/profile/:id
```

---

### 2. Service Controller
**File:** `src/controllers/Service.controller.ts`

#### Create Service
```http
POST /api/vendor/services
Authorization: Bearer {vendorToken}
Content-Type: application/json

{
  "category": "hall",
  "name": "Grand Ballroom - 500 Capacity",
  "description": "Luxurious ballroom perfect for weddings",
  "priceType": "fixed",
  "basePrice": 150000,
  "capacity": 500,
  "city": "Bangalore",
  "photos": ["url1", "url2"],
  "packageDetails": {
    "includes": ["AC", "Sound System", "Lighting"],
    "duration": "8 hours"
  }
}
```

#### Get My Services
```http
GET /api/vendor/services
Authorization: Bearer {vendorToken}
```

#### Update Service
```http
PUT /api/vendor/services/:id
Authorization: Bearer {vendorToken}
Content-Type: application/json

{
  "basePrice": 175000,
  "isActive": true
}
```

#### Delete Service (Soft Delete)
```http
DELETE /api/vendor/services/:id
Authorization: Bearer {vendorToken}
```

#### Get Service By ID (Public)
```http
GET /api/vendor/services/:id
```

---

### 3. Availability Controller
**File:** `src/controllers/Availability.controller.ts`

#### Set Availability
```http
POST /api/vendor/availability
Authorization: Bearer {vendorToken}
Content-Type: application/json

{
  "serviceId": "...",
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

#### Bulk Set Availability
```http
POST /api/vendor/availability/bulk
Authorization: Bearer {vendorToken}
Content-Type: application/json

{
  "serviceId": "...",
  "dates": ["2025-01-20", "2025-01-21", "2025-01-22"],
  "isFullDayService": true,
  "slots": []
}
```

#### Get Availability
```http
GET /api/vendor/availability/:serviceId?date=2025-01-15
GET /api/vendor/availability/:serviceId?startDate=2025-01-15&endDate=2025-01-31
```

---

## Routes

**File:** `src/routes/vendor.routes.ts`

All vendor routes are protected with:
- `authenticate` middleware - Verify JWT token
- `authorize(UserRole.VENDOR)` - Ensure vendor role

**Route Structure:**
- `/api/vendor/profile` - Profile management
- `/api/vendor/services` - Service CRUD
- `/api/vendor/availability` - Availability management

---

## Security Features

✅ **Ownership Verification** - Vendors can only modify their own resources  
✅ **Role-Based Access** - Only vendors can access these endpoints  
✅ **Input Validation** - All inputs validated  
✅ **Error Handling** - Comprehensive error messages  

---

## Testing

Use Postman collection: `Phase 3: Vendor APIs` folder

**Test Flow:**
1. Authenticate as vendor (Phase 1)
2. Create vendor profile
3. Create service
4. Set availability
5. Query availability

---

## Business Logic

### Profile Creation
- Validates GSTIN and PAN uniqueness
- Sets KYC status to PENDING by default
- Requires complete bank details

### Service Management
- Verifies vendor profile exists
- Adds service to vendor's service array
- Soft delete (sets isActive = false)

### Availability Management
- Prevents double booking
- Supports full-day and time-slot services
- Bulk operations for efficiency

---

## Error Handling

Common error responses:
- `400` - Missing/invalid fields
- `401` - Not authenticated
- `403` - Insufficient permissions (not owner)
- `404` - Resource not found
- `500` - Server error
