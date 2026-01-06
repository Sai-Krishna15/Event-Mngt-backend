EventHub - Event Management Marketplace
A comprehensive event management platform connecting customers with verified vendors for seamless event planning and service booking.

📋 Table of Contents
Overview
Features
Tech Stack
Project Structure
Getting Started
Development Phases
API Documentation
Environment Variables
Scripts
Contributing
🎯 Overview
EventHub is a unified backend API that powers a multi-sided marketplace for event management services. The platform uses an app-based authentication system where user roles are automatically detected based on which application they're using.

Three Separate Applications
The platform serves three distinct user types through separate applications:

Customer App (Mobile/Web): Browse, search, and book event services

Auto-assigns customer role on registration
Access to service discovery, cart, and booking features
Vendor App (Mobile/Web): Manage profiles, services, availability, and bookings

Auto-assigns vendor role on registration
Access to business management and booking dashboard
Admin Dashboard (Web): Oversee platform operations and user management

Auto-assigns admin role on registration
Access to platform administration features
How It Works
Each app sends a custom header (x-app-type) with API requests. The backend automatically:

Detects which app the request is from
Assigns the appropriate role on user registration
Validates that existing users are accessing from their correct app
For detailed information, see App-Based Authentication Guide.

✨ Features
Authentication & Authorization
🔐 OTP-based authentication (no passwords)
🎫 JWT access and refresh tokens
� App-based role detection - Roles automatically assigned based on which app is used
👥 Three separate apps: Customer App, Vendor App, Admin Dashboard
🔄 Automatic token refresh mechanism
🛡️ Role validation prevents users from accessing wrong app
Vendor Management
📝 Complete vendor profile management
🏢 Business information and verification
📸 Photo gallery with Cloudinary integration
⭐ Rating and review system
🎯 Service category management
Service Discovery
🔍 Advanced search with multiple filters
📍 Location-based search (city)
💰 Price range filtering
👥 Capacity-based filtering
⭐ Rating-based sorting
📊 Pagination support
Booking System
🛒 Shopping cart functionality
📅 Real-time availability checking
⏰ Time slot management
🔒 Automatic slot blocking on booking
💳 Multi-service booking support
📧 Booking confirmation system
Availability Management
📆 Date-wise availability tracking
⏱️ Customizable time slots
🚫 Slot status management (Available, Booked, Blocked)
🔄 Real-time availability updates
🛠️ Tech Stack
Backend
Runtime: Node.js with TypeScript
Framework: Express.js
Database: MongoDB with Mongoose ODM
Authentication: JWT (jsonwebtoken)
Security: bcryptjs, helmet, cors, express-rate-limit
File Upload: Multer + Cloudinary
Caching: Redis (planned)
Logging: Winston + Morgan
Scheduling: node-cron
Development Tools
Language: TypeScript
Dev Server: Nodemon + ts-node
Linting: ESLint with TypeScript support
Testing: Jest (configured)
📁 Project Structure
backend/
├── src/
│   ├── app.ts                 # Application entry point
│   ├── config/                # Configuration files
│   │   ├── database.ts        # MongoDB connection
│   │   └── cloudinary.ts      # Cloudinary setup
│   ├── controllers/           # Request handlers
│   │   ├── Auth.controller.ts
│   │   ├── Vendor.controller.ts
│   │   ├── Search.controller.ts
│   │   ├── Cart.controller.ts
│   │   └── Booking.controller.ts
│   ├── models/                # Mongoose schemas
│   │   ├── User.model.ts
│   │   ├── VendorProfile.model.ts
│   │   ├── Service.model.ts
│   │   ├── Availability.model.ts
│   │   ├── Cart.model.ts
│   │   └── Booking.model.ts
│   ├── routes/                # API routes
│   │   ├── index.ts           # Route aggregator
│   │   ├── auth.routes.ts
│   │   ├── vendor.routes.ts
│   │   ├── search.routes.ts
│   │   ├── cart.routes.ts
│   │   └── booking.routes.ts
│   ├── services/              # Business logic
│   │   ├── OTP.service.ts
│   │   └── JWT.service.ts
│   ├── middleware/            # Custom middleware
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   └── README/                # Phase documentation
│       └── phases/
│           ├── PHASE1_AUTHENTICATION.md
│           ├── PHASE2_MODELS.md
│           ├── PHASE3_VENDOR_APIS.md
│           └── PHASE4_SERVICE_SEARCH.md
├── package.json
└── tsconfig.json
🚀 Getting Started
Prerequisites
Node.js (v18 or higher)
MongoDB (v6 or higher)
npm or yarn
Installation
Clone the repository

git clone https://github.com/varun1734/Event-Management-App.git
cd Event-Management-App/backend
Install dependencies

npm install
Set up environment variables

Create a .env file in the backend directory:

# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/eventhub

# JWT Secrets
JWT_ACCESS_SECRET=your_access_token_secret_here
JWT_REFRESH_SECRET=your_refresh_token_secret_here

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Redis (optional, for caching)
REDIS_URL=redis://localhost:6379

# Razorpay (for payments - future phase)
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
Start MongoDB

# Using MongoDB service
mongod
Run the development server

npm run dev
The server will start at http://localhost:5000

📚 Development Phases
The project is developed in phases, each building upon the previous:

### ✅ Phase 1: Authentication
- OTP-based authentication system
- JWT token management
- Role-based access control
- [Documentation](src/README/phases/PHASE1_AUTHENTICATION.md)

### ✅ Phase 2: Core Models
- User, VendorProfile, Service models
- Availability and time slot management
- Database schema design
- [Documentation](src/README/phases/PHASE2_MODELS.md)

### ✅ Phase 3: Vendor APIs
- Vendor profile CRUD operations
- Service management
- Availability scheduling
- Photo upload with Cloudinary
- [Documentation](src/README/phases/PHASE3_VENDOR_APIS.md)

### ✅ Phase 4: Service Search
- Advanced search functionality
- Multi-filter support (category, city, price, capacity, rating)
- Sorting and pagination
- Public service discovery
- [Documentation](src/README/phases/PHASE4_SERVICE_SEARCH.md)

### ✅ Phase 5: Cart & Booking
- Shopping cart management
- Real-time availability checking
- Booking creation and management
- Automatic slot blocking
- Vendor booking dashboard

### ✅ Phase 5.5: Subscription System
- Three-tier subscription model (Basic ₹5000, Pro ₹10000, Ultra Pro ₹20000)
- Subscription management (create, upgrade, downgrade, renew, cancel)
- Service limit enforcement based on tier
- Feature-based access control
- Payment history tracking
- [Documentation](backend/src/README/SUBSCRIPTION_SYSTEM.md)

### ✅ Phase 6: Payments
- Razorpay integration
- Payment processing for bookings and subscriptions
- Refund management with tiered policy
- Transaction history
- Webhook handling for real-time updates
- Signature verification and security

### ✅ Phase 7: Reviews & Ratings
- Multi-dimensional rating system (overall + 4 detailed categories)
- Customer reviews with title, comment, and photo uploads (up to 5)
- Edit reviews within 7 days of posting
- Vendor responses to customer reviews
- Helpful voting system
- Review flagging and moderation
- Automatic rating calculations and updates
- One review per booking enforcement
- Rating breakdown and distribution analytics
- [Documentation](backend/src/README/phases/PHASE7_REVIEWS_RATINGS.md)

### ✅ Phase 8: Admin Panel
- Three-tier permission system (SUPER_ADMIN, MODERATOR, ANALYST)
- Analytics dashboard with revenue, user growth, and booking statistics
- User management (ban, unban, delete)
- Vendor KYC approval/rejection and account suspension
- Review moderation for flagged content
- Booking management and admin-initiated cancellations
- Subscription modification (SUPER_ADMIN only)
- Comprehensive audit logging system
- [Documentation](backend/src/README/phases/PHASE8_ADMIN_PANEL.md)

### ✅ Phase 9: Notifications System
- Multi-channel notification system (Email, SMS, Push, In-App)
- Email notifications with professional HTML templates (Nodemailer)
- In-app notification center with read/unread tracking
- User notification preferences with granular controls
- Quiet hours support
- Automatic notifications for bookings, payments, and reviews
- 7 API endpoints for notification management
- Auto-cleanup of old read notifications
- [Documentation](backend/src/README/phases/PHASE9_NOTIFICATIONS.md)

---

## 📖 API Documentation

### Base URL
```
http://localhost:5000/api
Authentication Endpoints
Method	Endpoint	Description	Auth Required
POST	/auth/otp-send	Send OTP to phone	No
POST	/auth/otp-verify	Verify OTP and login	No
GET	/auth/me	Get current user	Yes
POST	/auth/refresh	Refresh access token	No
POST	/auth/logout	Logout user	Yes
Vendor Endpoints
Method	Endpoint	Description	Auth Required
POST	/vendor/profile	Create vendor profile	Vendor
GET	/vendor/profile	Get vendor profile	Vendor
PUT	/vendor/profile	Update vendor profile	Vendor
POST	/vendor/services	Create service	Vendor
GET	/vendor/services	Get vendor's services	Vendor
PUT	/vendor/services/:id	Update service	Vendor
DELETE	/vendor/services/:id	Delete service	Vendor
POST	/vendor/availability	Set availability	Vendor
GET	/vendor/availability	Get availability	Vendor
Search Endpoints
Method	Endpoint	Description	Auth Required
GET	/search/services	Search services	No
GET	/search/services/:id	Get service details	No
GET	/search/vendors/:id	Get vendor details	No
Cart Endpoints
Method	Endpoint	Description	Auth Required
POST	/cart	Add to cart	Customer
GET	/cart	Get cart	Customer
PUT	/cart/:itemId	Update cart item	Customer
DELETE	/cart/:itemId	Remove from cart	Customer
DELETE	/cart	Clear cart	Customer
Booking Endpoints
Method	Endpoint	Description	Auth Required
POST	/bookings	Create booking	Customer
GET	/bookings	Get customer bookings	Customer
GET	/bookings/:id	Get booking details	Customer/Vendor
DELETE	/bookings/:id	Cancel booking	Customer
GET	/bookings/vendor/list	Get vendor bookings	Vendor
PUT	/bookings/:id/status	Update booking status	Vendor
For detailed API documentation with request/response examples, refer to the Postman collection.

🔐 Environment Variables
Variable	Description	Required
PORT	Server port number	Yes
NODE_ENV	Environment (development/production)	Yes
MONGODB_URI	MongoDB connection string	Yes
JWT_ACCESS_SECRET	Secret for access tokens	Yes
JWT_REFRESH_SECRET	Secret for refresh tokens	Yes
CLOUDINARY_CLOUD_NAME	Cloudinary cloud name	Yes
CLOUDINARY_API_KEY	Cloudinary API key	Yes
CLOUDINARY_API_SECRET	Cloudinary API secret	Yes
REDIS_URL	Redis connection URL	No
RAZORPAY_KEY_ID	Razorpay key ID	No
RAZORPAY_KEY_SECRET	Razorpay key secret	No
📜 Scripts
# Development
npm run dev          # Start development server with hot reload

# Production
npm run build        # Compile TypeScript to JavaScript
npm start            # Start production server

# Code Quality
npm run lint         # Run ESLint
npm test             # Run tests (Jest)
🤝 Contributing
Branch Strategy
phase1 - Authentication implementation
phase2 - Core models
phase3 - Vendor APIs
phase4 - Service search
phase5 - Cart & Booking
main - Production-ready code
Development Workflow
Create a feature branch from the appropriate phase branch
Make your changes
Test thoroughly
Submit a pull request
📝 License
ISC

👨‍💻 Author
Jay Kothuri

🙏 Acknowledgments
Express.js team for the excellent framework
MongoDB team for the robust database
All contributors and testers
📞 Support
For issues and questions:
- Create an issue on GitHub
- Contact: [Your contact information]

---

**Built with ❤️ for seamless event management**
