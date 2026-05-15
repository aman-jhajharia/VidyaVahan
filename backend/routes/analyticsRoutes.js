const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getSummary,
  districtAnalytics,
  genderAnalytics,
  gradeAnalytics,
  dropoutBucketAnalytics,
  blockRankingAnalytics,
  facetAnalytics,
  filterOptions,
} = require('../controllers/analyticsController');

// All analytics routes require authentication
router.use(protect);

router.get('/summary', getSummary);
router.get('/district', districtAnalytics);
router.get('/gender', genderAnalytics);
router.get('/grades', gradeAnalytics);
router.get('/dropout-buckets', dropoutBucketAnalytics);
router.get('/block-ranking', blockRankingAnalytics);
router.get('/facet-analysis', facetAnalytics);
router.get('/filters', filterOptions);

module.exports = router;
