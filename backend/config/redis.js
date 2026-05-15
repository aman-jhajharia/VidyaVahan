/**
 * ============================================================
 * VidyaVahan — Redis Configuration
 * ============================================================
 * 
 * Redis is used for CACHING expensive MongoDB aggregation results.
 * 
 * WHY REDIS?
 * - MongoDB aggregation pipelines ($facet, $bucket, $group) are CPU-intensive
 * - District analytics queries scan thousands of documents
 * - Redis stores pre-computed results in-memory → sub-millisecond reads
 * - Reduces MongoDB load by 90%+ for repeated queries
 * 
 * CACHE STRATEGY: Cache-Aside (Lazy Loading)
 * 1. Check Redis first
 * 2. On MISS → run MongoDB aggregation → store result in Redis
 * 3. On HIT → return cached result directly
 * 4. On CSV Upload → invalidate all related caches
 */

const Redis = require('ioredis');

let redisClient = null;
let isRedisConnected = false;

const connectRedis = () => {
  try {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || '127.0.0.1',
      port: parseInt(process.env.REDIS_PORT) || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
      // Retry strategy: exponential backoff with max 3 second delay
      retryStrategy: (times) => {
        if (times > 10) {
          console.error('❌ Redis: Max retry attempts reached. Operating without cache.');
          return null; // Stop retrying
        }
        const delay = Math.min(times * 200, 3000);
        return delay;
      },
      // Don't block app startup if Redis is down
      lazyConnect: false,
      maxRetriesPerRequest: 3,
    });

    redisClient.on('connect', () => {
      isRedisConnected = true;
      console.log('✅ Redis Connected');
    });

    redisClient.on('error', (err) => {
      isRedisConnected = false;
      console.error(`❌ Redis Error: ${err.message}`);
    });

    redisClient.on('close', () => {
      isRedisConnected = false;
      console.warn('⚠️  Redis connection closed');
    });

    return redisClient;
  } catch (error) {
    console.error(`❌ Redis connection failed: ${error.message}`);
    isRedisConnected = false;
    return null;
  }
};

const getRedisClient = () => redisClient;
const getRedisStatus = () => isRedisConnected;

module.exports = { connectRedis, getRedisClient, getRedisStatus };
