# Quick Start Guide

## Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

---

## Installation Steps

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Setup

Create `.env` file in the `backend` directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/eventhub
JWT_SECRET=your_secret_key_here
JWT_REFRESH_SECRET=your_refresh_secret_here
```

### 3. Start MongoDB

**Local MongoDB:**
```bash
mongod
```

**Or use MongoDB Atlas** and update `MONGODB_URI` in `.env`

### 4. Start Development Server

```bash
npm run dev
```

Server will start on `http://localhost:5000`

---

## Verify Installation

### Test Health Endpoint

```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "EventHub API is running",
  "timestamp": "2025-01-13T00:00:00.000Z"
}
```

---

## Testing with Postman

1. Import collection from `src/README/postman/EventHub_API.postman_collection.json`
2. Set environment variables:
   - `base_url`: `http://localhost:5000/api`
   - `vendor_phone`: `9999999999`
   - `otp`: `123456`

3. Test authentication flow:
   - Send OTP
   - Verify OTP
   - Access protected endpoints

---

## Development Tips

### OTP in Development

In development mode, OTPs are logged to console:

```
╔════════════════════════════════╗
║  OTP for 9876543210: 123456  ║
╚════════════════════════════════╝
```

### Auto-Restart

The server uses `nodemon` and will automatically restart when you make changes.

### Database GUI

Use MongoDB Compass to view and manage your database:
- Connection string: `mongodb://localhost:27017/eventhub`

---

## Next Steps

- Review [Phase Documentation](./phases/) to understand the API structure
- Import and explore the [Postman Collection](./postman/)
- Check [Server Management](./SERVER_MANAGEMENT.md) for deployment info
