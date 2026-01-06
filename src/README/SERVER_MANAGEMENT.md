# Server Management Guide

## Development

### Starting the Server

```bash
cd backend
npm run dev
```

Server runs on `http://localhost:5000` with auto-reload via nodemon.

### Environment Variables

Required `.env` file:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/eventhub
JWT_SECRET=your_secret_key_here
JWT_REFRESH_SECRET=your_refresh_secret_here
```

---

## Production Deployment

### Prerequisites

- Node.js 18+ installed
- MongoDB instance (Atlas recommended)
- Process manager (PM2 recommended)

### Build

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` folder.

### Start Production Server

```bash
npm start
```

Or with PM2:
```bash
pm2 start dist/app.js --name eventhub-api
pm2 save
pm2 startup
```

---

## MongoDB Setup

### Local MongoDB

```bash
# Install MongoDB
# macOS
brew install mongodb-community

# Ubuntu
sudo apt-get install mongodb

# Start MongoDB
mongod
```

### MongoDB Atlas (Cloud)

1. Create account at [mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)
2. Create cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

---

## Monitoring

### PM2 Monitoring

```bash
# View logs
pm2 logs eventhub-api

# Monitor resources
pm2 monit

# Restart
pm2 restart eventhub-api

# Stop
pm2 stop eventhub-api
```

### Health Check

```bash
curl http://localhost:5000/api/health
```

---

## Backup & Restore

### Backup MongoDB

```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

---

### ❌ MongoDB connection fails

**Check**:
1. MongoDB is running: `mongod`
2. Connection string in `.env`: `MONGODB_URI=mongodb://localhost:27017/eventhub`
3. No firewall blocking port 27017

---

## 📋 Phase-by-Phase Testing

### ✅ Phase 1: Authentication (COMPLETE)

**Endpoints**:
- ✅ `GET /api/health`
- ✅ `POST /api/auth/otp-send`
- ✅ `POST /api/auth/otp-verify`
- ✅ `POST /api/auth/refresh`
- ✅ `GET /api/auth/me`

**Test Checklist**:
- [x] Health check responds
- [x] OTP sent successfully
- [x] OTP appears in console
- [x] Can login as customer
- [x] Can login as vendor
- [x] Can login as admin
- [x] JWT token works
- [x] Protected route requires auth
- [x] Token refresh works
- [x] Rate limiting active (3 OTP/5min)

---

### ✅ Phase 2: Database Models (COMPLETE)

**Models Created**:
- [x] VendorProfile
- [x] Service
- [x] Availability
- [x] Cart
- [x] Booking
- [x] Payment
- [x] Payout

**Verification**:
```bash
mongorestore --uri="mongodb://localhost:27017/eventhub" ./backup/eventhub
```

---

## Security Checklist

- [ ] Use strong JWT secrets
- [ ] Enable HTTPS in production
- [ ] Set up rate limiting
- [ ] Configure CORS properly
- [ ] Use environment variables for secrets
- [ ] Enable MongoDB authentication
- [ ] Regular security updates
- [ ] Monitor error logs

---

## Performance Optimization

### Database Indexes

All models include optimized indexes. Monitor with:
```javascript
db.collection.getIndexes()
```

### Caching

Consider implementing Redis for:
- Session management
- OTP storage
- Frequently accessed data

### Load Balancing

Use Nginx or cloud load balancer for multiple instances.

---

## Troubleshooting

### Server Won't Start

1. Check MongoDB is running
2. Verify `.env` file exists
3. Check port 5000 is available
4. Review error logs

### Database Connection Issues

1. Verify MongoDB URI
2. Check network connectivity
3. Ensure MongoDB is running
4. Check authentication credentials

### OTP Not Sending

1. Check console logs (development)
2. Verify SMS gateway config (production)
3. Check rate limiting

---

## Scaling

### Horizontal Scaling

1. Use load balancer
2. Deploy multiple instances
3. Use shared MongoDB (Atlas)
4. Implement Redis for sessions

### Vertical Scaling

1. Increase server resources
2. Optimize database queries
3. Add database indexes
4. Enable compression
