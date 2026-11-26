const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { verifyAuth, requireRole } = require('../middleware/auth');

// All task routes require authentication
router.use(verifyAuth);

// Task retrieval (offline sync source for inspectors, citywide task source for supervisors)
router.get('/my-tasks', requireRole('inspector', 'supervisor'), taskController.getMyTasks);

// General tasks list (Supervisor sees all, Inspector sees filtered)
router.get('/', taskController.getTasks);

// Single task details
router.get('/:id', taskController.getTaskById);

// Create task (Supervisor only)
router.post('/', requireRole('supervisor'), taskController.createTask);

// Update task (Supervisor can edit all; Inspector can update status)
router.patch('/:id', taskController.updateTask);

// Reassign task (Supervisor only)
router.patch('/:id/assign', requireRole('supervisor'), taskController.assignTask);

module.exports = router;
