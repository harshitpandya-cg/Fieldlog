const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyAuth, requireRole } = require('../middleware/auth');

router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.get('/me', verifyAuth, authController.getMe);
router.post(
  '/register-inspector',
  verifyAuth,
  requireRole('supervisor'),
  authController.registerInspector
);

module.exports = router;
