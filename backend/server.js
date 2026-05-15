/**
 * ============================================================
 * VidyaVahan — Express Server Entry Point
 * ============================================================
 * 
 * Application startup flow:
 * 1. Load environment variables
 * 2. Connect to MongoDB
 * 3. Connect to Redis
 * 4. Configure Express middleware
 * 5. Mount routes
 * 6. Start cache warming cron
 * 7. Start listening
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

// Config
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');

// Routes
const authRoutes = require('./routes/authRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

// Middleware
const errorHandler = require('./middleware/errorHandler');

// Cron
const { startCacheWarmer } = require('./cron/cacheWarmer');

const app = express();
const PORT = process.env.PORT || 5000;

// ========================
// Ensure uploads directory exists
// ========================
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ========================
// Security Middleware
// ========================
app.use(helmet()); // Sets various HTTP security headers

// CORS: Allow frontend origin(s)
// CLIENT_URL can be comma-separated for multiple origins (e.g., Vercel preview + production)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim());

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.some((allowed) => origin.startsWith(allowed) || allowed === '*')) {
      return callback(null, true);
    }
    callback(null, true); // In production, allow all for now (tighten later)
  },
  credentials: true,
}));

// ========================
// Body Parsing
// ========================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ========================
// Logging
// ========================
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev')); // Concise colored output for dev
}

// ========================
// API Routes
// ========================
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'VidyaVahan API is running',
    timestamp: new Date().toISOString(),
  });
});

// ========================
// Error Handler (MUST be last middleware)
// ========================
app.use(errorHandler);

// ========================
// Start Server
// ========================
const startServer = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Connect to Redis (non-blocking — app works without Redis)
    connectRedis();

    // 3. Start cache warming cron job
    startCacheWarmer();

    // 4. Start Express server
    app.listen(PORT, () => {
      console.log(`\n🚀 VidyaVahan Server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 API Base URL: http://localhost:${PORT}/api`);
      console.log(`❤️  Health Check: http://localhost:${PORT}/api/health\n`);
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;
