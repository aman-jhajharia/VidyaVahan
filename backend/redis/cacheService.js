/**
 * ============================================================
 * VidyaVahan — Redis Cache Service
 * ============================================================
 * 
 * CACHE-ASIDE PATTERN EXPLAINED:
 * ==============================
 * 
 * Traditional approach (no cache):
 *   Client → Server → MongoDB (expensive aggregation) → Server → Client
 *   Every request hits MongoDB. Slow for complex $facet queries.
 * 
 * Cache-Aside pattern:
 *   Request 1 (CACHE MISS):
 *     Client → Server → Redis (miss) → MongoDB → Redis (store) → Client
 *   
 *   Request 2+ (CACHE HIT):
 *     Client → Server → Redis (hit) → Client
 *     MongoDB is NEVER touched. Response in ~1ms instead of ~500ms.
 * 
 * CACHE INVALIDATION:
 *   When new CSV data is uploaded → all analytics caches are cleared
 *   This ensures users always see fresh data after uploads.
 * 
 * TTL (Time To Live):
 *   All cache entries expire after 1 hour (3600 seconds).
 *   Even without explicit invalidation, stale data is auto-removed.
 */

const { getRedisClient, getRedisStatus } = require('../config/redis');

// Cache TTL: 1 hour in seconds
const CACHE_TTL = 3600;

// Prefix for all VidyaVahan cache keys
const CACHE_PREFIX = 'vidyavahan:analytics:';

/**
 * Generate a deterministic cache key from endpoint + filters
 * Uses sorted JSON to ensure same filters always produce same key
 */
const generateCacheKey = (endpoint, filters = {}) => {
  // Sort filter keys for deterministic hashing
  const sortedFilters = Object.keys(filters)
    .sort()
    .reduce((acc, key) => {
      if (filters[key] !== undefined && filters[key] !== null && filters[key] !== '') {
        acc[key] = filters[key];
      }
      return acc;
    }, {});

  const filterString = JSON.stringify(sortedFilters);
  return `${CACHE_PREFIX}${endpoint}:${filterString}`;
};

/**
 * GET from cache
 * Returns parsed data if hit, null if miss
 */
const getFromCache = async (key) => {
  if (!getRedisStatus()) {
    console.log('⚠️  [CACHE] Redis not available — skipping cache check');
    return null;
  }

  try {
    const redis = getRedisClient();
    const cached = await redis.get(key);

    if (cached) {
      console.log(`✅ [CACHE HIT]  Key: ${key}`);
      return JSON.parse(cached);
    }

    console.log(`❌ [CACHE MISS] Key: ${key}`);
    return null;
  } catch (error) {
    console.error(`⚠️  [CACHE ERROR] Get failed: ${error.message}`);
    return null;
  }
};

/**
 * SET in cache with TTL
 */
const setInCache = async (key, data, ttl = CACHE_TTL) => {
  if (!getRedisStatus()) {
    console.log('⚠️  [CACHE] Redis not available — skipping cache set');
    return false;
  }

  try {
    const redis = getRedisClient();
    await redis.setex(key, ttl, JSON.stringify(data));
    console.log(`📦 [CACHE SET]  Key: ${key} | TTL: ${ttl}s`);
    return true;
  } catch (error) {
    console.error(`⚠️  [CACHE ERROR] Set failed: ${error.message}`);
    return false;
  }
};

/**
 * INVALIDATE OR WRITE-THROUGH cache
 * Called after CSV upload to ensure fresh data
 * 
 * WRITE-THROUGH PATTERN (Requirement implementation):
 * Instead of just deleting the cache (invalidate-only),
 * we proactively compute and write the new data into Redis
 * right after the upload completes, so the next user gets an instant response.
 */
const invalidateAnalyticsCache = async () => {
  if (!getRedisStatus()) return false;

  try {
    const redis = getRedisClient();
    // 1. Invalidate (Clear existing caches)
    const keys = await redis.keys(`${CACHE_PREFIX}*`);
    if (keys.length > 0) {
      await redis.del(...keys);
      console.log(`🗑️  [CACHE INVALIDATED] Cleared ${keys.length} analytics cache entries`);
    }

    // 2. Write-Through (Proactively warm up the most common queries)
    console.log('🔄 [WRITE-THROUGH] Proactively populating cache after new data upload...');
    
    // We dynamically require aggregationService here to avoid circular dependency
    // between aggregationService and cacheService
    const {
      getDashboardSummary,
      getDistrictRollup,
      getGenderAnalysis,
      getGradeAnalysis,
      getDropoutBuckets,
      getBlockRanking,
    } = require('./aggregationService');

    // Run the global (no-filter) aggregations to write them through to the cache
    await Promise.all([
      getDashboardSummary({}),
      getDistrictRollup({}),
      getGenderAnalysis({}),
      getGradeAnalysis({}),
      getDropoutBuckets({}),
      getBlockRanking({}),
    ]);
    
    console.log('✅ [WRITE-THROUGH] Cache successfully populated with fresh data');

    return true;
  } catch (error) {
    console.error(`⚠️  [CACHE ERROR] Write-through failed: ${error.message}`);
    return false;
  }
};

/**
 * Cache-Aside wrapper
 * Checks cache first, falls back to fetcher function, stores result
 */
const cacheAside = async (endpoint, filters, fetcherFn) => {
  const key = generateCacheKey(endpoint, filters);

  // Step 1: Check cache
  const cached = await getFromCache(key);
  if (cached) {
    return { data: cached, fromCache: true };
  }

  // Step 2: Cache miss — execute the fetcher (MongoDB aggregation)
  const freshData = await fetcherFn();

  // Step 3: Store in cache for next time
  await setInCache(key, freshData);

  return { data: freshData, fromCache: false };
};

module.exports = {
  generateCacheKey,
  getFromCache,
  setInCache,
  invalidateAnalyticsCache,
  cacheAside,
  CACHE_TTL,
  CACHE_PREFIX,
};
