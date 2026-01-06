# Phase 7: Reviews & Ratings System

## Overview

The EventHub platform includes a comprehensive review and rating system that enables customers to share feedback about vendors and services, while allowing vendors to respond and engage with their customers. The system features detailed ratings, photo uploads, helpful voting, and moderation capabilities.

---

## Features

### Customer Features
- ⭐ **Multi-dimensional Ratings**: Overall rating plus 4 detailed categories
- 📝 **Detailed Reviews**: Title, comment, and up to 5 photos
- ✏️ **Edit Reviews**: Update reviews within 7 days of posting
- 👍 **Helpful Votes**: Vote on helpful reviews
- 🚩 **Flag Reviews**: Report inappropriate content for moderation
- 📊 **Review History**: View all your past reviews

### Vendor Features
- 💬 **Respond to Reviews**: Engage with customer feedback
- 📈 **Rating Analytics**: Detailed breakdown of ratings
- 🎯 **Performance Tracking**: Monitor rating trends over time

### System Features
- 🔒 **One Review Per Booking**: Prevents duplicate reviews
- ✅ **Automatic Verification**: Reviews linked to completed bookings
- 🎨 **Photo Support**: Up to 5 photos per review via Cloudinary
- 📊 **Automatic Rating Updates**: Vendor/service ratings update in real-time
- 🛡️ **Moderation System**: Flagged reviews for admin review

---

## Rating System

### Overall Rating (1-5 stars)
The primary rating that appears on vendor profiles and search results.

### Detailed Rating Categories

| Category | Description |
|----------|-------------|
| **Service Quality** | Quality of the service provided |
| **Communication** | Responsiveness and clarity of communication |
| **Value for Money** | Price vs. quality ratio |
| **Professionalism** | Professional conduct and behavior |

### Rating Calculation

**Vendor Rating**:
- Calculated from all approved reviews
- Rounded to 1 decimal place (e.g., 4.7)
- Updated automatically when new reviews are added
- Includes rating distribution (5★, 4★, 3★, 2★, 1★)

**Service Rating**:
- Calculated from reviews mentioning the specific service
- Helps customers choose between vendor's offerings

---

## API Endpoints

### Base URL
```
/api/reviews
```

---

## Public Endpoints

### Get Vendor Reviews

```http
GET /api/reviews/vendor/:vendorId?page=1&limit=10&sort=recent
```

**Query Parameters**:
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 50)
- `sort` (optional): Sort order
  - `recent`: Most recent first (default)
  - `helpful`: Most helpful first
  - `rating_high`: Highest rated first
  - `rating_low`: Lowest rated first

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "userId": {
        "name": "John Doe",
        "phone": "+919876543210"
      },
      "vendorId": "...",
      "overallRating": 4.5,
      "ratings": {
        "serviceQuality": 5,
        "communication": 4,
        "valueForMoney": 4,
        "professionalism": 5
      },
      "title": "Excellent service!",
      "comment": "The vendor was very professional and delivered exactly what we needed...",
      "photos": ["https://res.cloudinary.com/..."],
      "isVerified": true,
      "vendorResponse": {
        "comment": "Thank you for your kind words!",
        "respondedAt": "2025-12-17T10:30:00.000Z"
      },
      "helpfulVotes": 12,
      "createdAt": "2025-12-15T14:22:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "pages": 5
  }
}
```

### Get Service Reviews

```http
GET /api/reviews/service/:serviceId?page=1&limit=10
```

**Response**: Similar to vendor reviews, filtered by service.

### Get Review Statistics

```http
GET /api/reviews/stats/:vendorId
```

**Response**:
```json
{
  "success": true,
  "data": {
    "averageRating": 4.7,
    "totalReviews": 128,
    "ratingBreakdown": {
      "serviceQuality": 4.8,
      "communication": 4.6,
      "valueForMoney": 4.5,
      "professionalism": 4.9
    },
    "ratingDistribution": {
      "5": 85,
      "4": 30,
      "3": 8,
      "2": 3,
      "1": 2
    }
  }
}
```

---

## Customer Endpoints

**Authentication Required**: All endpoints require `Bearer token` and `customer` role.

### Create Review

```http
POST /api/reviews
Authorization: Bearer <token>
Content-Type: application/json

{
  "bookingId": "675a1b2c3d4e5f6g7h8i9j0k",
  "overallRating": 5,
  "ratings": {
    "serviceQuality": 5,
    "communication": 5,
    "valueForMoney": 4,
    "professionalism": 5
  },
  "title": "Amazing experience!",
  "comment": "The vendor exceeded all expectations. Highly professional and delivered outstanding results.",
  "photos": ["base64_encoded_image_1", "base64_encoded_image_2"]
}
```

**Validation**:
- Booking must exist and belong to the user
- Booking must be completed
- Cannot review the same booking twice
- All ratings must be between 1-5
- Title max 100 characters
- Comment max 1000 characters
- Maximum 5 photos

**Response**:
```json
{
  "success": true,
  "message": "Review created successfully",
  "data": {
    "_id": "...",
    "bookingId": "...",
    "overallRating": 5,
    "ratings": {...},
    "title": "Amazing experience!",
    "comment": "...",
    "photos": ["https://res.cloudinary.com/..."],
    "isVerified": true,
    "createdAt": "2025-12-17T18:30:00.000Z"
  }
}
```

**Effect**: Automatically updates vendor and service ratings.

### Get My Reviews

```http
GET /api/reviews/my-reviews?page=1&limit=10
Authorization: Bearer <token>
```

**Response**: List of all reviews created by the authenticated user.

### Update Review

```http
PUT /api/reviews/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "overallRating": 4,
  "ratings": {
    "serviceQuality": 4,
    "communication": 4,
    "valueForMoney": 4,
    "professionalism": 4
  },
  "title": "Updated title",
  "comment": "Updated comment..."
}
```

**Restrictions**:
- Can only update own reviews
- Can only update within 7 days of creation
- Cannot update if vendor has responded

**Effect**: Sets `isEdited: true` and `editedAt` timestamp.

### Delete Review

```http
DELETE /api/reviews/:id
Authorization: Bearer <token>
```

**Restrictions**:
- Can only delete own reviews
- Can delete at any time

**Effect**: Permanently deletes review and updates vendor/service ratings.

### Vote Review as Helpful

```http
POST /api/reviews/:id/helpful
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "message": "Vote recorded successfully",
  "data": {
    "helpfulVotes": 13
  }
}
```

**Note**: Users can only vote once per review. Voting again removes the vote.

### Flag Review

```http
POST /api/reviews/:id/flag
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Contains inappropriate language"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Review flagged for moderation",
  "data": {
    "flagged": true,
    "flagReason": "Contains inappropriate language"
  }
}
```

**Effect**: Review is flagged for admin moderation. Admins can approve or reject.

---

## Vendor Endpoints

**Authentication Required**: `Bearer token` and `vendor` role.

### Add Vendor Response

```http
POST /api/reviews/:id/response
Authorization: Bearer <token>
Content-Type: application/json

{
  "comment": "Thank you for your wonderful feedback! We're delighted to have served you."
}
```

**Validation**:
- Review must be for the vendor's services
- Comment max 500 characters
- Can only respond once per review

**Response**:
```json
{
  "success": true,
  "message": "Response added successfully",
  "data": {
    "_id": "...",
    "vendorResponse": {
      "comment": "Thank you for your wonderful feedback!...",
      "respondedAt": "2025-12-17T19:00:00.000Z",
      "respondedBy": "..."
    }
  }
}
```

**Effect**: Prevents customer from editing the review after vendor responds.

---

## Rating Calculation Details

### Vendor Rating Update Process

When a review is created, updated, or deleted:

1. **Calculate Average Rating**
   ```javascript
   averageRating = sum(all approved reviews) / total reviews
   ```

2. **Calculate Rating Breakdown**
   ```javascript
   serviceQuality = average(all serviceQuality ratings)
   communication = average(all communication ratings)
   valueForMoney = average(all valueForMoney ratings)
   professionalism = average(all professionalism ratings)
   ```

3. **Calculate Rating Distribution**
   ```javascript
   distribution = {
     5: count of 5-star reviews,
     4: count of 4-star reviews,
     3: count of 3-star reviews,
     2: count of 2-star reviews,
     1: count of 1-star reviews
   }
   ```

4. **Update Vendor Profile**
   - `rating`: Overall average (rounded to 1 decimal)
   - `totalReviews`: Total count
   - `ratingBreakdown`: Detailed category averages

### Service Rating Update

Similar process but filtered by specific service ID.

---

## Review Moderation

### Moderation Statuses

| Status | Description |
|--------|-------------|
| `pending` | Awaiting moderation (not used currently) |
| `approved` | Visible to public (default) |
| `rejected` | Hidden from public |

### Flagging Workflow

1. **User Flags Review**: Sets `flagged: true` and `flagReason`
2. **Admin Reviews**: Via admin panel `/api/admin/reviews/flagged`
3. **Admin Decision**:
   - **Approve**: Sets `flagged: false`, review remains visible
   - **Reject**: Keeps `flagged: true`, review hidden
   - **Delete**: Permanently removes review

### Auto-Verification

All reviews are automatically verified (`isVerified: true`) because they're linked to completed bookings.

---

## Integration Guide

### Frontend Integration

#### 1. Display Vendor Ratings

```javascript
const response = await fetch(`/api/reviews/stats/${vendorId}`);
const { data } = await response.json();

// Display overall rating
console.log(`${data.averageRating} ⭐ (${data.totalReviews} reviews)`);

// Display rating breakdown
console.log('Service Quality:', data.ratingBreakdown.serviceQuality);
console.log('Communication:', data.ratingBreakdown.communication);

// Display rating distribution
const distribution = data.ratingDistribution;
// Show bar chart: 5★ (85), 4★ (30), 3★ (8), etc.
```

#### 2. Create Review After Booking

```javascript
const createReview = async (bookingId, ratings, content) => {
  const response = await fetch('/api/reviews', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      bookingId,
      overallRating: ratings.overall,
      ratings: {
        serviceQuality: ratings.serviceQuality,
        communication: ratings.communication,
        valueForMoney: ratings.valueForMoney,
        professionalism: ratings.professionalism
      },
      title: content.title,
      comment: content.comment,
      photos: content.photos // base64 encoded
    })
  });
  
  return await response.json();
};
```

#### 3. Display Reviews List

```javascript
const getVendorReviews = async (vendorId, page = 1) => {
  const response = await fetch(
    `/api/reviews/vendor/${vendorId}?page=${page}&limit=10&sort=recent`
  );
  const { data, pagination } = await response.json();
  
  // Render reviews
  data.forEach(review => {
    console.log(`${review.overallRating}⭐ - ${review.title}`);
    console.log(review.comment);
    
    if (review.vendorResponse) {
      console.log('Vendor:', review.vendorResponse.comment);
    }
    
    console.log(`${review.helpfulVotes} people found this helpful`);
  });
};
```

#### 4. Handle Helpful Voting

```javascript
const voteHelpful = async (reviewId) => {
  const response = await fetch(`/api/reviews/${reviewId}/helpful`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const { data } = await response.json();
  // Update UI with new helpfulVotes count
};
```

---

## Best Practices

### For Customers

1. **Be Specific**: Provide detailed feedback about your experience
2. **Be Honest**: Share both positives and areas for improvement
3. **Add Photos**: Visual evidence enhances review credibility
4. **Update if Needed**: You can edit within 7 days if circumstances change

### For Vendors

1. **Respond Promptly**: Engage with reviews within 24-48 hours
2. **Be Professional**: Maintain a courteous tone even with negative reviews
3. **Thank Customers**: Show appreciation for positive feedback
4. **Address Concerns**: Acknowledge issues and explain resolutions
5. **Don't Argue**: Use responses to demonstrate professionalism

### For Platform

1. **Monitor Flagged Reviews**: Regular moderation prevents abuse
2. **Encourage Reviews**: Prompt customers after booking completion
3. **Showcase Top Reviews**: Feature highly-rated reviews prominently
4. **Trend Analysis**: Monitor rating trends to identify issues

---

## Error Handling

### Common Errors

#### 400 Bad Request - Already Reviewed
```json
{
  "success": false,
  "message": "You have already reviewed this booking"
}
```

#### 400 Bad Request - Booking Not Completed
```json
{
  "success": false,
  "message": "Can only review completed bookings"
}
```

#### 403 Forbidden - Edit Window Expired
```json
{
  "success": false,
  "message": "Reviews can only be edited within 7 days of creation"
}
```

#### 403 Forbidden - Vendor Responded
```json
{
  "success": false,
  "message": "Cannot edit review after vendor has responded"
}
```

#### 404 Not Found
```json
{
  "success": false,
  "message": "Review not found"
}
```

---

## Database Schema

### Review Model

```typescript
{
  bookingId: ObjectId,              // Reference to booking
  userId: ObjectId,                 // Customer who wrote review
  vendorId: ObjectId,               // Vendor being reviewed
  serviceId: ObjectId,              // Optional: specific service
  overallRating: Number,            // 1-5 stars
  ratings: {
    serviceQuality: Number,         // 1-5
    communication: Number,          // 1-5
    valueForMoney: Number,          // 1-5
    professionalism: Number         // 1-5
  },
  title: String,                    // Max 100 chars
  comment: String,                  // Max 1000 chars
  photos: [String],                 // Cloudinary URLs (max 5)
  isVerified: Boolean,              // Always true for booking-based reviews
  vendorResponse: {
    comment: String,                // Max 500 chars
    respondedAt: Date,
    respondedBy: ObjectId
  },
  helpfulVotes: Number,             // Count of helpful votes
  helpfulVoters: [ObjectId],        // Users who voted (hidden from API)
  flagged: Boolean,                 // Flagged for moderation
  flagReason: String,               // Reason for flagging
  moderationStatus: String,         // 'pending' | 'approved' | 'rejected'
  isEdited: Boolean,                // Has been edited
  editedAt: Date,                   // Last edit timestamp
  createdAt: Date,
  updatedAt: Date
}
```

### Indexes

```javascript
{ vendorId: 1, createdAt: -1 }     // Vendor reviews sorted by date
{ serviceId: 1, createdAt: -1 }    // Service reviews sorted by date
{ userId: 1, bookingId: 1 }        // Unique: one review per booking
{ overallRating: -1 }              // Sort by rating
{ moderationStatus: 1, createdAt: -1 }  // Moderation queue
{ flagged: 1 }                     // Flagged reviews
```

---

## Future Enhancements

1. **Review Templates**: Pre-filled review templates for common scenarios
2. **Review Reminders**: Automated emails/SMS prompting for reviews
3. **Review Rewards**: Incentivize quality reviews with discounts
4. **AI Moderation**: Automatic detection of inappropriate content
5. **Review Insights**: AI-powered sentiment analysis for vendors
6. **Video Reviews**: Support for video testimonials
7. **Review Verification**: Enhanced verification for high-value bookings

---

**Last Updated**: December 18, 2025  
**Version**: 1.0.0  
**Status**: ✅ Complete
