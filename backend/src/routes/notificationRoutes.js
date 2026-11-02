const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { verifyAuth } = require('../middleware/auth');

router.use(verifyAuth);

router.get('/', notificationController.getNotifications);
router.patch('/:id/read', notificationController.markAsRead);

module.exports = router;
