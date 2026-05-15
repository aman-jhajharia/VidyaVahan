/**
 * ============================================================
 * VidyaVahan — Cache Warming Cron Job
 * ============================================================
 * 
 * CACHE WARMING EXPLAINED:
 * ========================
 * Without warming: First user after cache expires gets slow response
 * With warming: Cron job pre-computes results BEFORE users request them
 * 
 * This runs every 30 minutes to keep commonly-accessed
 * analytics data fresh in Redis cache.
 * 
 * Schedule: "0,30 * * * *" = at minute 0 and 30 of every hour
 */

const cron = require('node-cron');
const {
  getDistrictRollup,
  getGenderAnalysis,
  getGradeAnalysis,
  getDropoutBuckets,
  getBlockRanking,
  getDashboardSummary,
} = require('../services/aggregationService');
const { getRedisStatus } = require('../config/redis');

const startCacheWarmer = () => {
  // Run every 30 minutes
  cron.schedule('0,30 * * * *', async () => {
    if (!getRedisStatus()) {
      console.log('⚠️  [CRON] Redis not available — skipping cache warming');
      return;
    }

    console.log('🔥 [CRON] Cache warming started...');
    const startTime = Date.now();

    try {
      // Pre-warm the most commonly accessed analytics
      // These run with empty filters (full dataset aggregation)
      await Promise.all([
        getDashboardSummary({}),
        getDistrictRollup({}),
        getGenderAnalysis({}),
        getGradeAnalysis({}),
        getDropoutBuckets({}),
        getBlockRanking({}),
      ]);

      const elapsed = Date.now() - startTime;
      console.log(`✅ [CRON] Cache warming completed in ${elapsed}ms`);
    } catch (error) {
      console.error(`❌ [CRON] Cache warming failed: ${error.message}`);
    }
  });

  console.log('⏰ Cache warming cron job scheduled (every 30 minutes)');
};

module.exports = { startCacheWarmer };
