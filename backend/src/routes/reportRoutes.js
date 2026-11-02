const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { verifyAuth, requireRole } = require('../middleware/auth');

// All report routes require authentication
router.use(verifyAuth);

// Idempotent sync endpoint (Inspector only)
router.post('/sync', requireRole('inspector'), reportController.syncReport);

// List reports
router.get('/', reportController.getReports);

// View report details
router.get('/:id', reportController.getReportById);

// Review report (Approve / Reject with feedback - Supervisor only)
router.patch('/:id/review', requireRole('supervisor'), reportController.reviewReport);

module.exports = router;
