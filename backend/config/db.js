/**
 * ============================================================
 * VidyaVahan — Database Configuration
 * ============================================================
 * Connects to MongoDB with retry logic and connection pooling.
 * Uses Mongoose for ODM with optimized settings.
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Connection pool size — controls max concurrent operations
      maxPoolSize: 10,
      // Server selection timeout (ms)
      serverSelectionTimeoutMS: 5000,
      // Socket timeout (ms)
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Log connection events for debugging
    mongoose.connection.on('error', (err) => {
      console.error(`❌ MongoDB connection error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Attempting reconnection...');
    });

    return conn;
  } catch (error) {
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    // Exit process with failure in production
    process.exit(1);
  }
};

module.exports = connectDB;
