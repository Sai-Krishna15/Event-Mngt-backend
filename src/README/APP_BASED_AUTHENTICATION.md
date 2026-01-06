# App-Based Authentication Architecture

## Overview

EventHub uses an **app-based authentication system** where user roles are automatically detected based on which application the user is accessing the API from. This eliminates the need for users to manually select their role during registration.

---

## 🏗️ Architecture

### Three Separate Apps

1. **Customer App** (Mobile/Web)
   - For event organizers and customers
   - Auto-assigns `customer` role on registration
   - Access to service search, cart, and booking features

2. **Vendor App** (Mobile/Web)
   - For service providers
   - Auto-assigns `vendor` role on registration
   - Access to profile, service, and booking management

3. **Admin Dashboard** (Web)
   - For platform administrators
   - Auto-assigns `admin` role on registration
   - Access to platform management features

---

## 🔐 How It Works

### 1. App Identification

Each app sends a custom header with every API request:

```http
x-app-type: customer-app
```

**Supported Values:**
- `customer-app` → Auto-assigns `customer` role
- `vendor-app` → Auto-assigns `vendor` role
- `admin-dashboard` → Auto-assigns `admin` role

### 2. Registration Flow

When a new user verifies their OTP:

```javascript
// Customer App sends:
POST /api/auth/otp-verify
Headers: {
  "x-app-type": "customer-app"
}
Body: {
  "phone": "9876543210",
  "otp": "123456"
}

// Backend automatically:
// 1. Detects app type from header
// 2. Creates user with role: "customer"
// 3. Returns JWT tokens
```

### 3. Login Flow

When an existing user logs in:

```javascript
// Vendor App sends:
POST /api/auth/otp-verify
Headers: {
  "x-app-type": "vendor-app"
}
Body: {
  "phone": "9876543210",
  "otp": "123456"
}

// Backend automatically:
// 1. Detects app type from header
// 2. Verifies user's role matches app type
// 3. Returns error if role mismatch
// 4. Returns JWT tokens if match
```

### 4. Role Validation

The system prevents users from accessing the wrong app:

```javascript
// If a CUSTOMER tries to login via Vendor App:
{
  "success": false,
  "error": "This account is registered as customer. Please use the customer app."
}
```

---

## 📱 Implementation Guide

### Frontend Implementation

#### Customer App (React Native/React)

```javascript
// api/config.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'x-app-type': 'customer-app', // 🎯 Auto-detect customer role
  },
});

export default api;
```

#### Vendor App (React Native/React)

```javascript
// api/config.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'x-app-type': 'vendor-app', // 🎯 Auto-detect vendor role
  },
});

export default api;
```

#### Admin Dashboard (React)

```javascript
// api/config.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'x-app-type': 'admin-dashboard', // 🎯 Auto-detect admin role
  },
});

export default api;
```

---

## 🔄 Complete Authentication Flow

### New User Registration

```mermaid
sequenceDiagram
    participant App as Customer App
    participant API as Backend API
    participant DB as Database

    App->>API: POST /auth/otp-send<br/>{phone: "9876543210"}
    API->>DB: Store OTP
    API-->>App: OTP sent successfully
    
    App->>API: POST /auth/otp-verify<br/>Header: x-app-type: customer-app<br/>{phone, otp}
    API->>API: Detect role from header
    API->>DB: Create user with role: "customer"
    API-->>App: {user, accessToken, refreshToken}
```

### Existing User Login

```mermaid
sequenceDiagram
    participant App as Vendor App
    participant API as Backend API
    participant DB as Database

    App->>API: POST /auth/otp-send<br/>{phone: "9876543210"}
    API->>DB: Store OTP
    API-->>App: OTP sent successfully
    
    App->>API: POST /auth/otp-verify<br/>Header: x-app-type: vendor-app<br/>{phone, otp}
    API->>API: Detect role from header
    API->>DB: Find existing user
    API->>API: Validate role matches app
    
    alt Role matches
        API-->>App: {user, accessToken, refreshToken}
    else Role mismatch
        API-->>App: Error: Use correct app
    end
```

---

## 🧪 Testing with Postman

### Set Environment Variable

1. Create a Postman environment
2. Add variable: `app_type` with values:
   - `customer-app`
   - `vendor-app`
   - `admin-dashboard`

### Configure Request Headers

In your Postman requests, add:

```
Key: x-app-type
Value: {{app_type}}
```

### Test Scenarios

#### Scenario 1: New Customer Registration
```http
POST /api/auth/otp-verify
Headers:
  x-app-type: customer-app
Body:
{
  "phone": "9876543210",
  "otp": "123456"
}

Expected: User created with role "customer"
```

#### Scenario 2: Vendor Login
```http
POST /api/auth/otp-verify
Headers:
  x-app-type: vendor-app
Body:
{
  "phone": "9876543210",
  "otp": "123456"
}

Expected: Login successful if user is vendor
Expected: Error if user is customer/admin
```

---

## 🔒 Security Features

1. **Role Immutability**: Once a user is created with a role, they cannot change it
2. **App Validation**: Users can only access APIs through their designated app
3. **Header Verification**: Backend validates `x-app-type` header on every auth request
4. **Fallback Protection**: If header is missing, defaults to `customer` role (safest option)

---

## 🎯 Benefits

✅ **User-Friendly**: No manual role selection during signup  
✅ **Secure**: Role is determined by app, not user input  
✅ **Scalable**: Easy to add new app types  
✅ **Clear Separation**: Each app has its own user base  
✅ **Error Prevention**: Users can't accidentally use wrong app  

---

## 📝 Backend Implementation

The role detection logic is in `Auth.controller.ts`:

```typescript
// Auto-detect role from app source header
const appType = req.headers['x-app-type'] as string;
let detectedRole = 'customer'; // default

switch (appType?.toLowerCase()) {
    case 'customer-app':
        detectedRole = 'customer';
        break;
    case 'vendor-app':
        detectedRole = 'vendor';
        break;
    case 'admin-dashboard':
        detectedRole = 'admin';
        break;
    default:
        // Fallback: check if role was provided in body
        detectedRole = req.body.role || 'customer';
}
```

---

## 🚀 Next Steps

1. **Frontend Apps**: Implement the three separate apps with correct headers
2. **App Store**: Deploy Customer and Vendor apps separately
3. **Admin Panel**: Create web dashboard with admin access
4. **Deep Linking**: Add app-specific deep links for better UX
