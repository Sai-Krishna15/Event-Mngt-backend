# EventHub Unified Backend API

**One API serving three frontends**: Customer App, Vendor App, and Admin Dashboard.

## ✨ Key Features

- **Role-Based Authentication**: Supports customer, vendor, and admin roles
- **OTP Login**: Phone number + OTP authentication
- **JWT Tokens**: Access and refresh token management
- **Vendor Management**: Complete vendor profile and service management
- **Secure**: Helmet, CORS, rate limiting
- **MongoDB**: Flexible NoSQL database
- **TypeScript**: Type-safe development

---

## 🚀 Quick Start

See [QUICK_START.md](./QUICK_START.md) for detailed setup instructions.

```bash
# Install dependencies
cd backend
npm install

# Start development server
npm run dev
```

Server runs on `http://localhost:5000`

---

## 📋 API Documentation

### Phase 1: Authentication ✅
- OTP-based authentication
- JWT token management
- Role-based access control

### Phase 2: Core Models ✅
- User, VendorProfile, Service
- Availability, Cart, Booking
- Payment, Payout

### Phase 3: Vendor APIs ✅
- Vendor profile management
- Service CRUD operations
- Availability management

See [phases/](./phases/) folder for detailed phase documentation.

---

## 🧪 Testing

Import the Postman collection from [postman/EventHub_API.postman_collection.json](./postman/EventHub_API.postman_collection.json)

---

## 🛣️ Roadmap

- ✅ Phase 1: Authentication
- ✅ Phase 2: Core Models
- ✅ Phase 3: Vendor APIs
- ⏳ Phase 4: Service Search
- ⏳ Phase 5: Cart & Booking
- ⏳ Phase 6: Payments (Razorpay)
- ⏳ Phase 7: Admin APIs
- ⏳ Phase 8: Testing

---

## 📚 Additional Documentation

- [Quick Start Guide](./QUICK_START.md)
- [Testing Guide](./TESTING_GUIDE.md)
- [Server Management](./SERVER_MANAGEMENT.md)
- [App Detection](./APP_DETECTION.md)
- [Phase Documentation](./phases/)
- [Postman Collection](./postman/)

---

## 🎯 Three Frontend Apps

This backend serves:

1. **Customer Mobile App** (React Native)
2. **Vendor Mobile App** (React Native)
3. **Admin Web Dashboard** (Next.js)

All use the same API with role-based authentication.

---

## 📄 License

ISC
