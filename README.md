# 🔐 Secure Login System

A backend prototype demonstrating **IP-based** and **GPS-based** login restrictions built with **Node.js, Express, and MongoDB**.

---

## 📁 Project Structure

```
secure-login/
├── server.js                  # Entry point
├── package.json
├── .env.example               # Environment variables template
├── config/
│   └── db.js                  # MongoDB connection
├── models/
│   ├── User.js                # User schema (email, password, allowedIP, GPS)
│   └── Session.js             # Session schema (sessionId, isActive, device...)
├── controllers/
│   └── authController.js      # register, login, logout, protected logic
├── middleware/
│   └── auth.js                # JWT verifier + session validator
├── routes/
│   └── auth.js                # Route definitions
└── utils/
    └── security.js            # Haversine formula, IP extractor, logger
```

---

## ⚙️ Setup Instructions

### Prerequisites
- **Node.js** v18+
- **MongoDB** running locally (or a MongoDB Atlas URI)

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Configure environment
```bash
cp .env.example .env
# Edit .env and set your MONGO_URI and JWT_SECRET
```

**.env:**
```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/secure_login
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=1h
```

### Step 3: Start the server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

You should see:
```
✅ MongoDB Connected: localhost
🚀 Server running on http://localhost:3000
```

---

## 🔑 How Security Works

### 1. IP Restriction
- Each user stores an `allowedIP` during registration
- On login, the server captures the client IP from `x-forwarded-for` header or `req.ip`
- If the incoming IP ≠ `allowedIP` → **login rejected + suspicious attempt logged**

### 2. GPS Restriction (Haversine Formula)
- Each user stores `latitude`, `longitude`, `radius` (in meters)
- On login, frontend sends current `latitude` and `longitude`
- Server calculates distance using **Haversine formula**
- If `distance > radius` → **login rejected + suspicious attempt logged**

### 3. Combined Logic
Login succeeds **only if**:
- ✅ Password is correct
- ✅ Client IP matches `allowedIP`
- ✅ GPS location is within `radius` meters of `allowedLocation`

### 4. Session Control
- Only **one active session per user** (previous sessions invalidated on new login)
- Sessions stored in MongoDB with `isActive` flag
- Logout sets `isActive: false` — the JWT becomes useless even if not expired
- Sessions auto-expire after 1 hour via MongoDB TTL index

---

## 🌐 API Endpoints

### `POST /api/auth/register`
Register a new user with allowed IP and GPS location.

**Request Body:**
```json
{
  "email": "alice@example.com",
  "password": "securePass123",
  "allowedIP": "127.0.0.1",
  "allowedLocation": {
    "latitude": 17.3850,
    "longitude": 78.4867,
    "radius": 1000
  }
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully.",
  "user": {
    "id": "...",
    "email": "alice@example.com",
    "allowedIP": "127.0.0.1",
    "allowedLocation": { "latitude": 17.385, "longitude": 78.4867, "radius": 1000 }
  }
}
```

---

### `POST /api/auth/login`
Authenticate with credentials + GPS coordinates.

**Request Body:**
```json
{
  "email": "alice@example.com",
  "password": "securePass123",
  "latitude": 17.3851,
  "longitude": 78.4868
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful.",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "session": {
    "sessionId": "uuid-v4",
    "ip": "127.0.0.1",
    "location": { "latitude": 17.3851, "longitude": 78.4868 },
    "distanceFromAllowedCenter": "14 meters",
    "device": "PostmanRuntime/7.x"
  }
}
```

**IP Mismatch Response (403):**
```json
{
  "success": false,
  "message": "Suspicious login attempt: IP address not authorized.",
  "details": { "clientIP": "192.168.1.5", "allowedIP": "127.0.0.1" }
}
```

**Location Out of Range (403):**
```json
{
  "success": false,
  "message": "Suspicious login attempt: Location not within allowed area.",
  "details": { "distanceFromAllowed": "2540 meters", "allowedRadius": "1000 meters" }
}
```

---

### `GET /api/auth/protected`
Access a protected resource. Requires `Authorization: Bearer <token>`.

**Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "🔒 Access granted to protected resource.",
  "data": {
    "user": { "id": "...", "email": "alice@example.com" },
    "session": {
      "sessionId": "uuid-v4",
      "ip": "127.0.0.1",
      "location": { "latitude": 17.3851, "longitude": 78.4868 },
      "device": "PostmanRuntime/7.x",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

---

### `POST /api/auth/logout`
Invalidate the current session.

**Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully. Session has been invalidated."
}
```

---

## 🧪 curl Examples

### 1. Register a user
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "securePass123",
    "allowedIP": "127.0.0.1",
    "allowedLocation": {
      "latitude": 17.3850,
      "longitude": 78.4867,
      "radius": 1000
    }
  }'
```

### 2. Login (success — correct IP + inside radius)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "securePass123",
    "latitude": 17.3851,
    "longitude": 78.4868
  }'
```

### 3. Access protected route (replace TOKEN with your JWT)
```bash
curl -X GET http://localhost:3000/api/auth/protected \
  -H "Authorization: Bearer TOKEN"
```

### 4. Logout
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer TOKEN"
```

### 5. Login with wrong IP (simulated via header)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "X-Forwarded-For: 192.168.1.99" \
  -d '{
    "email": "alice@example.com",
    "password": "securePass123",
    "latitude": 17.3851,
    "longitude": 78.4868
  }'
# Expected: 403 IP mismatch
```

### 6. Login with location outside radius (New York vs Hyderabad)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "securePass123",
    "latitude": 40.7128,
    "longitude": -74.0060
  }'
# Expected: 403 Location out of range
```

---

## 🧮 Haversine Formula

Implemented in `utils/security.js`:

```
a = sin²(Δlat/2) + cos(lat1) × cos(lat2) × sin²(Δlon/2)
c = 2 × atan2(√a, √(1−a))
d = R × c   (R = 6,371,000 meters)
```

This gives the shortest distance between two GPS points on Earth's surface.

---

## 🛡️ Security Notes

| Threat | Mitigation |
|--------|-----------|
| Brute force | Passwords hashed with bcrypt (cost factor 12) |
| Token theft | Sessions validated in DB — logout truly invalidates |
| Location spoofing | Server-side Haversine check (not trusted from client) |
| IP spoofing | Uses normalized IP, supports X-Forwarded-For in proxy setups |
| Session hijacking | One active session per user; old sessions invalidated on new login |
| Token expiry bypass | DB session check independent of JWT expiry |

> **Note:** In production, add rate limiting (e.g., `express-rate-limit`), HTTPS, and consider IP spoofing defenses at the load balancer level.
