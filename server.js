const { OFFICE_CONFIG } = require('./config/officeConfig');
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// ─── Connect to MongoDB ───────────────────────
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      family: 4
    });
    console.log("✅ MongoDB Connected");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

connectDB();

// ─── MIDDLEWARES (FIXED CORS HERE) ────────────
app.use(cors({
  origin: "*",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('trust proxy', true);

// ─── ROUTES ───────────────────────────────────
app.use('/api/auth', require('./routes/auth'));

// ─── HEALTH CHECK ─────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🔐 Secure Login System — API is running',
    version: '1.0.0',
    endpoints: {
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      protected: 'GET /api/auth/protected',
      logout: 'POST /api/auth/logout',
    },
  });
});

// ─── 404 HANDLER ──────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found.`
  });
});

// ─── GLOBAL ERROR HANDLER ─────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error.'
  });
});

// ─── START SERVER ─────────────────────────────
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log('📋 Endpoints:');
  console.log(`   POST   http://localhost:${PORT}/api/auth/register`);
  console.log(`   POST   http://localhost:${PORT}/api/auth/login`);
  console.log(`   GET    http://localhost:${PORT}/api/auth/protected`);
  console.log(`   POST   http://localhost:${PORT}/api/auth/logout`);
});