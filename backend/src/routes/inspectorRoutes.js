const express = require('express');
const router = express.Router();
const inspectorController = require('../controllers/inspectorController');
const { verifyAuth, requireRole } = require('../middleware/auth');

// All inspector management endpoints require Supervisor privileges
router.use(verifyAuth, requireRole('supervisor'));

router.get('/', inspectorController.getInspectors);
router.get('/:id', inspectorController.getInspectorById);
router.patch('/:id', inspectorController.updateInspector);

module.exports = router;
