# Phase 2: Core Models

## Overview

Phase 2 establishes the foundational data models for the EventHub marketplace, covering vendors, services, bookings, payments, and more.

---

## Models Implemented

### 1. VendorProfile Model
**File:** `src/models/VendorProfile.model.ts`

**Purpose:** Store vendor business information and KYC details

**Key Fields:**
- `userId` - Reference to User
- `businessName` - Business name
- `gstin` - GST identification number
- `pan` - PAN card number
- `kycStatus` - Pending/Approved/Rejected
- `kycDocuments` - Array of document URLs
- `bankDetails` - Account information
- `address` - Business address
- `rating` - Average rating (0-5)
- `totalBookings` - Total completed bookings

---

### 2. Service Model
**File:** `src/models/Service.model.ts`

**Purpose:** Vendor service offerings

**Key Fields:**
- `vendorId` - Reference to VendorProfile
- `category` - ServiceCategory enum (hall, catering, decoration, etc.)
- `name` - Service name
- `description` - Detailed description
- `priceType` - Fixed/Per Person/Per Hour
- `basePrice` - Base price
- `photos` - Array of image URLs
- `capacity` - Service capacity
- `city` - Service location
- `rating` - Service rating
- `isActive` - Active status

**Categories:**
- `HALL` - Event venues
- `CATERING` - Food services
- `DECORATION` - Decoration services
- `LIGHTING` - Lighting services
- `PHOTOGRAPHY` - Photography/videography
- `STAFF` - Event staff

---

### 3. Availability Model
**File:** `src/models/Availability.model.ts`

**Purpose:** Manage service availability and time slots

**Key Fields:**
- `serviceId` - Reference to Service
- `date` - Availability date
- `isFullDayService` - Full day or time slots
- `slots` - Array of time slots with status

**Slot Status:**
- `AVAILABLE` - Open for booking
- `BOOKED` - Already booked
- `BLOCKED` - Blocked by vendor

---

### 4. Cart Model
**File:** `src/models/Cart.model.ts`

**Purpose:** Customer shopping cart

**Key Fields:**
- `userId` - Reference to User
- `items` - Array of cart items
  - `serviceId` - Service reference
  - `date` - Booking date
  - `slots` - Selected time slots
  - `price` - Item price
- `totalAmount` - Cart total

---

### 5. Booking Model
**File:** `src/models/Booking.model.ts`

**Purpose:** Confirmed service bookings

**Key Fields:**
- `customerId` - Customer reference
- `vendorId` - Vendor reference
- `serviceId` - Service reference
- `bookingDate` - Event date
- `slots` - Booked time slots
- `status` - Booking status
- `totalAmount` - Booking amount
- `paymentStatus` - Payment status

**Booking Status:**
- `PENDING` - Awaiting confirmation
- `CONFIRMED` - Confirmed by vendor
- `COMPLETED` - Event completed
- `CANCELLED` - Cancelled

---

### 6. Payment Model
**File:** `src/models/Payment.model.ts`

**Purpose:** Payment transactions

**Key Fields:**
- `bookingId` - Booking reference
- `userId` - User reference
- `amount` - Payment amount
- `paymentMethod` - Payment method
- `razorpayOrderId` - Razorpay order ID
- `razorpayPaymentId` - Razorpay payment ID
- `status` - Payment status

---

### 7. Payout Model
**File:** `src/models/Payout.model.ts`

**Purpose:** Vendor payouts

**Key Fields:**
- `vendorId` - Vendor reference
- `bookingId` - Booking reference
- `amount` - Payout amount
- `platformFee` - Platform commission
- `netAmount` - Amount after fee
- `status` - Payout status
- `processedAt` - Processing timestamp

---

## Database Indexes

All models include optimized indexes for:
- Frequent queries (userId, vendorId, serviceId)
- Search operations (city, category)
- Sorting (rating, price, date)

---

## Relationships

```
User (Customer/Vendor)
  ├── VendorProfile (if vendor)
  │     ├── Services
  │     │     └── Availability
  │     └── Payouts
  ├── Cart
  │     └── CartItems (Services)
  ├── Bookings
  │     └── Payments
  └── Reviews
```

---

## Next Steps

These models are ready for Phase 3 (Vendor APIs) and beyond. All models include:
- Proper validation
- Timestamps (createdAt, updatedAt)
- JSON transformation (removes __v)
- Optimized indexes
