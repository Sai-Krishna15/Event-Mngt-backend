# Merchant Subscription System

## Overview

The EventHub platform now includes a comprehensive subscription system for merchants (vendors) with three tiers: **Basic**, **Pro**, and **Ultra Pro**. This system enables monetization and provides different feature access levels based on subscription tiers.

---

## Subscription Tiers

### 📦 Basic - ₹5,000/month

**Perfect for getting started**

- **Max Services**: 5
- **Analytics**: Basic
- **Support**: Standard
- **Featured Listing**: ❌
- **Top Placement**: ❌
- **Custom Branding**: ❌

### 🚀 Pro - ₹10,000/month

**For growing businesses**

- **Max Services**: 15
- **Analytics**: Advanced
- **Support**: Priority
- **Featured Listing**: ✅
- **Top Placement**: ❌
- **Custom Branding**: ❌

### 💎 Ultra Pro - ₹20,000/month

**For enterprise-level vendors**

- **Max Services**: Unlimited
- **Analytics**: Premium
- **Support**: 24/7
- **Featured Listing**: ✅
- **Top Placement**: ✅
- **Custom Branding**: ✅

---

## API Endpoints

### Base URL
```
/api/subscription
```

### Public Endpoints

#### Get All Subscription Plans
```http
GET /api/subscription/plans
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "tier": "basic",
      "name": "Basic",
      "price": 5000,
      "currency": "INR",
      "duration": 30,
      "features": {
        "maxServices": 5,
        "analytics": "basic",
        "support": "standard",
        "featuredListing": false,
        "topPlacement": false,
        "customBranding": false
      },
      "description": "Perfect for getting started"
    },
    // ... other tiers
  ]
}
```

---

### Protected Endpoints (Require Authentication)

#### Create Subscription
```http
POST /api/subscription
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "tier": "basic",
  "paymentMethod": "razorpay",
  "transactionId": "txn_123456789"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription created successfully",
  "data": {
    "_id": "...",
    "vendorId": "...",
    "tier": "basic",
    "status": "active",
    "startDate": "2025-12-17T...",
    "endDate": "2026-01-16T...",
    "features": { ... },
    "paymentHistory": [ ... ]
  }
}
```

---

#### Get Current Subscription
```http
GET /api/subscription
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "vendorId": "...",
    "tier": "pro",
    "status": "active",
    "startDate": "2025-12-17T...",
    "endDate": "2026-01-16T...",
    "autoRenew": false,
    "features": {
      "maxServices": 15,
      "analytics": "advanced",
      "support": "priority",
      "featuredListing": true,
      "topPlacement": false,
      "customBranding": false
    }
  },
  "isExpired": false
}
```

---

#### Upgrade Subscription
```http
PUT /api/subscription/upgrade
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "newTier": "pro",
  "paymentMethod": "razorpay",
  "transactionId": "txn_987654321"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription upgraded successfully",
  "data": { ... }
}
```

**Notes:**
- Can only upgrade to a higher tier
- Extends subscription duration by the new plan's duration
- Immediate access to new features

---

#### Downgrade Subscription
```http
PUT /api/subscription/downgrade
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "newTier": "basic"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription downgraded successfully. Changes are effective immediately.",
  "data": { ... }
}
```

**Notes:**
- Can only downgrade to a lower tier
- Takes effect immediately
- Will fail if current service count exceeds new tier limit

---

#### Renew Subscription
```http
PUT /api/subscription/renew
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "paymentMethod": "razorpay",
  "transactionId": "txn_111222333"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription renewed successfully",
  "data": { ... }
}
```

**Notes:**
- Renews at the same tier
- If subscription is still active, extends from current end date
- If expired, starts from current date

---

#### Cancel Subscription
```http
DELETE /api/subscription
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription cancelled successfully. You can continue using services until the end date.",
  "data": { ... }
}
```

**Notes:**
- Sets status to "cancelled"
- Disables auto-renewal
- Services remain accessible until end date

---

#### Check Feature Access
```http
GET /api/subscription/feature-access?feature=featuredListing
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "hasAccess": true,
  "feature": "featuredListing",
  "featureValue": true,
  "currentTier": "pro",
  "features": { ... }
}
```

---

## Subscription Lifecycle

```mermaid
graph TD
    A[Vendor Registers] --> B{Has Subscription?}
    B -->|No| C[Create Subscription]
    B -->|Yes| D[Check Status]
    
    C --> E[Active Subscription]
    
    D --> F{Status?}
    F -->|Active| G{Expired?}
    F -->|Expired| H[Renew Required]
    F -->|Cancelled| H
    
    G -->|No| E
    G -->|Yes| H
    
    E --> I[Access Features]
    I --> J{Want to Change?}
    
    J -->|Upgrade| K[Upgrade Tier]
    J -->|Downgrade| L[Downgrade Tier]
    J -->|Cancel| M[Cancel Subscription]
    J -->|Continue| E
    
    K --> E
    L --> E
    M --> N[Wait for Expiry]
    
    H --> O[Payment]
    O --> E
```

---

## Middleware Integration

### checkActiveSubscription

Validates that the vendor has an active, non-expired subscription.

**Usage:**
```typescript
router.post('/some-route', authenticate, checkActiveSubscription, controller);
```

**Error Response:**
```json
{
  "success": false,
  "message": "No active subscription found. Please subscribe to a plan to continue."
}
```

---

### checkServiceLimit

Validates that the vendor hasn't exceeded their service creation limit.

**Usage:**
```typescript
router.post('/services', authenticate, checkServiceLimit, createService);
```

**Error Response:**
```json
{
  "success": false,
  "message": "Service limit reached. Your basic plan allows 5 services. Please upgrade your subscription to add more services.",
  "currentCount": 5,
  "maxAllowed": 5,
  "tier": "basic"
}
```

---

### checkFeatureAccess

Validates access to specific features based on subscription tier.

**Usage:**
```typescript
router.post('/featured', 
  authenticate, 
  checkFeatureAccess('featuredListing', true), 
  controller
);
```

**Error Response:**
```json
{
  "success": false,
  "message": "This feature is not available in your current plan. Please upgrade to access featuredListing.",
  "tier": "basic"
}
```

---

## Database Schema

### Subscription Model

```typescript
{
  vendorId: ObjectId,           // Reference to VendorProfile
  tier: String,                 // 'basic' | 'pro' | 'ultra_pro'
  status: String,               // 'active' | 'expired' | 'cancelled' | 'pending'
  startDate: Date,              // Subscription start date
  endDate: Date,                // Subscription expiry date
  autoRenew: Boolean,           // Auto-renewal flag
  paymentHistory: [
    {
      amount: Number,
      paymentDate: Date,
      paymentMethod: String,
      transactionId: String,
      status: String            // 'success' | 'failed' | 'pending'
    }
  ],
  features: {
    maxServices: Number,        // -1 for unlimited
    analytics: String,          // 'basic' | 'advanced' | 'premium'
    support: String,            // 'standard' | 'priority' | '24/7'
    featuredListing: Boolean,
    topPlacement: Boolean,
    customBranding: Boolean
  },
  createdAt: Date,
  updatedAt: Date
}
```

### VendorProfile Updates

Added fields:
```typescript
{
  subscriptionId: ObjectId,     // Quick reference to subscription
  subscriptionTier: String,     // Cached tier for performance
  subscriptionStatus: String    // Cached status for performance
}
```

---

## Integration Guide

### For Frontend Developers

#### 1. Display Subscription Plans

```javascript
const response = await fetch('/api/subscription/plans');
const { data: plans } = await response.json();

// Display plans in UI
plans.forEach(plan => {
  console.log(`${plan.name}: ₹${plan.price}/month`);
});
```

#### 2. Create Subscription

```javascript
const createSubscription = async (tier, paymentDetails) => {
  const response = await fetch('/api/subscription', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      tier,
      paymentMethod: paymentDetails.method,
      transactionId: paymentDetails.txnId
    })
  });
  
  return await response.json();
};
```

#### 3. Check Current Subscription

```javascript
const getCurrentSubscription = async () => {
  const response = await fetch('/api/subscription', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const { data, isExpired } = await response.json();
  
  if (isExpired) {
    // Show renewal prompt
  }
  
  return data;
};
```

#### 4. Handle Service Creation

```javascript
const createService = async (serviceData) => {
  try {
    const response = await fetch('/api/vendor/services', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(serviceData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      
      if (error.message.includes('Service limit reached')) {
        // Show upgrade prompt
        showUpgradeModal(error.tier, error.maxAllowed);
      }
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating service:', error);
  }
};
```

---

## Error Handling

### Common Error Codes

| Status | Message | Action |
|--------|---------|--------|
| 400 | Invalid subscription tier | Check tier value |
| 403 | No active subscription found | Redirect to subscription page |
| 403 | Service limit reached | Show upgrade prompt |
| 403 | Feature not available in plan | Show upgrade prompt |
| 404 | No subscription found | Create new subscription |
| 409 | Already have active subscription | Use upgrade/downgrade |

---

## Testing Checklist

### Subscription Creation
- [ ] Create Basic subscription
- [ ] Create Pro subscription
- [ ] Create Ultra Pro subscription
- [ ] Attempt to create duplicate subscription
- [ ] Verify payment history is recorded

### Service Limits
- [ ] Create services up to Basic limit (5)
- [ ] Attempt to exceed Basic limit
- [ ] Upgrade to Pro and create more services
- [ ] Verify Ultra Pro has unlimited services

### Upgrade/Downgrade
- [ ] Upgrade from Basic to Pro
- [ ] Upgrade from Pro to Ultra Pro
- [ ] Downgrade from Ultra Pro to Pro
- [ ] Attempt to downgrade with too many services
- [ ] Verify features update correctly

### Expiry Handling
- [ ] Check subscription status when expired
- [ ] Verify access is blocked after expiry
- [ ] Renew expired subscription
- [ ] Verify auto-renewal (when implemented)

---

## Future Enhancements

1. **Payment Gateway Integration**
   - Razorpay integration for automated payments
   - Payment webhooks for status updates
   - Refund handling

2. **Auto-Renewal**
   - Automatic subscription renewal
   - Payment retry logic
   - Grace period handling

3. **Notifications**
   - Email notifications for expiry
   - SMS alerts for payment failures
   - In-app notifications

4. **Analytics Dashboard**
   - Subscription revenue tracking
   - Tier distribution analytics
   - Churn rate monitoring

5. **Promo Codes**
   - Discount codes
   - Trial periods
   - Referral bonuses

---

## Support

For issues or questions regarding the subscription system:
- Check this documentation first
- Review API endpoint responses for error details
- Contact backend team for integration support

---

**Last Updated**: December 17, 2025
**Version**: 1.0.0
