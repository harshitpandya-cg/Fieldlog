const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyAuth, requireRole } = require('../middleware/auth');

// Public authentication routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);

// Protected routes
router.get('/me', verifyAuth, authController.getMe);
router.post('/switch-role', verifyAuth, authController.switchRole);
router.post(
  '/register-inspector',
  verifyAuth,
  requireRole('supervisor'),
  authController.registerInspector
);

module.exports = router;
