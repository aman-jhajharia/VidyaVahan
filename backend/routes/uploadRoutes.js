const express = require('express');
const router = express.Router();
const { upload, uploadCSV, getUploadHistory } = require('../controllers/uploadController');
const { protect, authorize } = require('../middleware/auth');

// CSV upload — restricted to block officers, district officers, and admins
router.post(
  '/csv',
  protect,
  authorize('admin', 'district_officer', 'block_officer'),
  upload.single('file'),
  uploadCSV
);

// Upload history
router.get('/history', protect, getUploadHistory);

module.exports = router;
