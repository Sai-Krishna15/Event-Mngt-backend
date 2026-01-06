# Phase 4: Service Search

## Overview

Phase 4 implements customer-facing service search and discovery functionality with advanced filtering, sorting, and browsing capabilities.

---

## Features Implemented

✅ Advanced search with multiple filters  
✅ Category and city browsing  
✅ Price range and capacity filtering  
✅ Multiple sorting options  
✅ Pagination support  
✅ Service details and discovery  
✅ Similar services recommendation  

---

## Controller

### Search Controller
**File:** `src/controllers/Search.controller.ts`

All endpoints are **public** (no authentication required).

---

## API Endpoints

### Advanced Search
```http
GET /api/search/services?q=ballroom&category=hall&city=Bangalore&minPrice=100000&maxPrice=200000&sortBy=rating&page=1&limit=20
```

**Query Parameters**:
- `q` - Search term (searches name and description)
- `category` - Filter by category (hall, catering, decoration, etc.)
- `city` - Filter by city
- `minPrice` - Minimum price
- `maxPrice` - Maximum price
- `minCapacity` - Minimum capacity
- `minRating` - Minimum rating (0-5)
- `sortBy` - Sort option: `price`, `-price`, `rating`, `newest`, `popular`
- `page` - Page number (default: 1)
- `limit` - Results per page (default: 20)

**Response**:
```json
{
  "success": true,
  "data": {
    "services": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    },
    "filters": {
      "q": "ballroom",
      "category": "hall",
      "city": "Bangalore",
      "priceRange": { "min": 100000, "max": 200000 },
      "sortBy": "rating"
    }
  }
}
```

---

### Get Categories
```http
GET /api/search/categories
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "category": "hall",
      "count": 25,
      "avgPrice": 150000,
      "avgRating": 4.5
    },
    ...
  ]
}
```

---

### Get Cities
```http
GET /api/search/cities
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "city": "Bangalore",
      "count": 45,
      "categories": ["hall", "catering", "decoration"]
    },
    ...
  ]
}
```

---

### Browse by Category
```http
GET /api/search/category/hall?city=Bangalore&page=1&limit=20
```

**Response**: Paginated list of services in the category

---

### Browse by City
```http
GET /api/search/city/Bangalore?category=catering&page=1&limit=20
```

**Response**: Paginated list of services in the city

---

### Service Details
```http
GET /api/search/services/:id
```

**Response**:
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "Grand Ballroom",
    "description": "...",
    "category": "hall",
    "basePrice": 150000,
    "capacity": 500,
    "city": "Bangalore",
    "rating": 4.5,
    "vendorId": {
      "businessName": "Elite Events",
      "rating": 4.7,
      "totalBookings": 150
    }
  }
}
```

---

### Similar Services
```http
GET /api/search/services/:id/similar?limit=5
```

**Response**: Array of similar services (same category and city)

---

## Sorting Options

| Sort Value | Description |
|------------|-------------|
| `price` | Price: Low to High |
| `-price` | Price: High to Low |
| `rating` | Highest Rated |
| `newest` | Recently Added |
| `popular` | Most Bookings |

---

## Use Cases

### Customer Browsing
1. Browse all categories
2. Select a category
3. Filter by city and price
4. View service details
5. Check similar services

### Search Flow
1. Search for "wedding hall"
2. Filter by city: "Bangalore"
3. Set price range: 100k-200k
4. Sort by rating
5. View top results

### Discovery
1. Get all cities with services
2. Select city
3. Browse available categories
4. View services in category

---

## Performance Features

✅ **Indexed Queries** - All filters use database indexes  
✅ **Pagination** - Efficient data loading  
✅ **Aggregation** - Fast category/city stats  
✅ **Selective Population** - Only necessary vendor data  

---

## Testing

Use Postman collection: `Phase4_Service_Search.postman_collection.json`

**Test Scenarios**:
1. Search without filters
2. Search with text query
3. Filter by category and city
4. Filter by price range
5. Test all sorting options
6. Browse categories
7. Browse cities
8. Get service details
9. Get similar services

---

## Error Handling

- Invalid service ID → 404
- Invalid query parameters → Returns empty results
- Server errors → 500 with error message
