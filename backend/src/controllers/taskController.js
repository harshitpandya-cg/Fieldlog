const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { createTaskSchema, updateTaskSchema, assignTaskSchema } = require('../validators/taskValidator');

/**
 * Standard checklist templates by infrastructure category
 */
const DEFAULT_CHECKLISTS = {
  road_potholes: [
    { id: 'rp-1', text: 'Road surface integrity and crack severity assessed', category: 'Pavement', isMandatory: true },
    { id: 'rp-2', text: 'Pothole dimensions (depth, diameter) measured', category: 'Pavement', isMandatory: true },
    { id: 'rp-3', text: 'Traffic hazard level and warning signage needed evaluated', category: 'Safety', isMandatory: true },
    { id: 'rp-4', text: 'Sub-base erosion or water pooling checked', category: 'Drainage', isMandatory: false },
    { id: 'rp-5', text: 'Photographic evidence captured with scale reference', category: 'Evidence', isMandatory: true },
  ],
  drainage_systems: [
    { id: 'dr-1', text: 'Stormwater grate & drain intake clear of debris', category: 'Intake', isMandatory: true },
    { id: 'dr-2', text: 'Sediment buildup and silt accumulation checked', category: 'Channel', isMandatory: true },
    { id: 'dr-3', text: 'Culvert structural cracks or collapse risk inspected', category: 'Structure', isMandatory: true },
    { id: 'dr-4', text: 'Water outflow and backflow hazards verified', category: 'Flow', isMandatory: true },
    { id: 'dr-5', text: 'Photographs of drain intake and outlet captured', category: 'Evidence', isMandatory: true },
  ],
  streetlights: [
    { id: 'sl-1', text: 'Luminaire lamp and photocell condition checked', category: 'Electrical', isMandatory: true },
    { id: 'sl-2', text: 'Pole structural stability and corrosion inspection', category: 'Structural', isMandatory: true },
    { id: 'sl-3', text: 'Junction box wiring and ground connection secured', category: 'Safety', isMandatory: true },
    { id: 'sl-4', text: 'Photographic evidence of pole ID plate and fixture captured', category: 'Evidence', isMandatory: true },
  ],
  public_facilities: [
    { id: 'pf-1', text: 'Structural walls, ceiling, and foundation inspected', category: 'Structure', isMandatory: true },
    { id: 'pf-2', text: 'Plumbing fixtures and water leaks inspected', category: 'Utilities', isMandatory: true },
    { id: 'pf-3', text: 'Fire exit access and emergency lighting verified', category: 'Safety', isMandatory: true },
    { id: 'pf-4', text: 'ADA accessibility ramps and handrails inspected', category: 'Accessibility', isMandatory: false },
    { id: 'pf-5', text: 'Photographs of defect areas and asset tags captured', category: 'Evidence', isMandatory: true },
  ],
  construction: [
    { id: 'cn-1', text: 'Perimeter barricades and warning signage in place', category: 'Safety', isMandatory: true },
    { id: 'cn-2', text: 'Excavation shoring and trench protection verified', category: 'Structural', isMandatory: true },
    { id: 'cn-3', text: 'Material storage complies with safety clearances', category: 'Operations', isMandatory: false },
    { id: 'cn-4', text: 'Environmental silt fencing and dust suppression active', category: 'Environmental', isMandatory: true },
    { id: 'cn-5', text: 'Site progress photos and safety checklist recorded', category: 'Evidence', isMandatory: true },
  ],
  general_maintenance: [
    { id: 'gm-1', text: 'Overall asset condition and serviceability assessed', category: 'General', isMandatory: true },
    { id: 'gm-2', text: 'Safety hazards or immediate risks documented', category: 'Safety', isMandatory: true },
    { id: 'gm-3', text: 'Maintenance equipment or parts requirements identified', category: 'Maintenance', isMandatory: false },
    { id: 'gm-4', text: 'Photographic evidence of asset condition captured', category: 'Evidence', isMandatory: true },
  ],
};

/**
 * POST /api/v1/tasks
 * Supervisor creates a new inspection task
 */
async function createTask(req, res, next) {
  try {
    const validatedData = createTaskSchema.parse(req.body);

    // Verify assigned inspector exists and is active, with graceful fallback to active roster
    let inspector = null;
    if (mongoose.Types.ObjectId.isValid(validatedData.assignedTo)) {
      inspector = await User.findOne({
        _id: validatedData.assignedTo,
        role: 'inspector',
        isActive: true,
      });
    }

    if (!inspector) {
      inspector = await User.findOne({ role: 'inspector', isActive: true });
    }

    if (!inspector) {
      return res.status(400).json({
        success: false,
        message: 'No active field inspector available in the system roster.',
      });
    }

    // Merge default checklist if none provided
    const checklistTemplate =
      validatedData.checklistTemplate && validatedData.checklistTemplate.length > 0
        ? validatedData.checklistTemplate
        : DEFAULT_CHECKLISTS[validatedData.category] || DEFAULT_CHECKLISTS.general_maintenance;

    const task = new Task({
      title: validatedData.title,
      description: validatedData.description,
      category: validatedData.category,
      priority: validatedData.priority,
      assignedTo: inspector._id,
      assignedBy: req.user._id,
      location: {
        type: 'Point',
        coordinates: validatedData.location.coordinates,
        address: validatedData.location.address,
        siteName: validatedData.location.siteName || '',
      },
      deadline: new Date(validatedData.deadline),
      specialInstructions: validatedData.specialInstructions || '',
      status: 'assigned',
      checklistTemplate,
    });

    await task.save();

    // Notify inspector
    await Notification.create({
      userId: inspector._id,
      type: 'task_assigned',
      title: `New Inspection Assigned: ${task.title}`,
      message: `You have been assigned to inspect ${task.location.address} by ${new Date(task.deadline).toLocaleDateString()}. Priority: ${task.priority.toUpperCase()}`,
      relatedTaskId: task._id,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email phone')
      .populate('assignedBy', 'name email');

    return res.status(201).json({
      success: true,
      message: `Inspection task "${task.title}" created and assigned to ${inspector.name}.`,
      task: populatedTask,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/tasks
 * Get all tasks with filtering (Supervisors get team view; Inspectors get redirected or scoped)
 */
async function getTasks(req, res, next) {
  try {
    const { status, priority, category, search, assignedTo } = req.query;

    const query = {};

    // If an inspector calls this directly, restrict to their own tasks
    if (req.user.role === 'inspector') {
      query.assignedTo = req.user._id;
    } else if (assignedTo) {
      query.assignedTo = assignedTo;
    }

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
        { 'location.siteName': { $regex: search, $options: 'i' } },
      ];
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email phone')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/tasks/my-tasks
 * Inspector retrieves all tasks assigned to them (used for caching offline)
 * Supervisor retrieves citywide tasks for operational tracking
 */
async function getMyTasks(req, res, next) {
  try {
    const filter = req.user.role === 'inspector' ? { assignedTo: req.user._id } : {};
    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email phone')
      .populate('assignedBy', 'name email')
      .sort({ deadline: 1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/tasks/:id
 * Retrieve details of a single task
 */
async function getTaskById(req, res, next) {
  try {
    const { id } = req.params;

    const task = await Task.findById(id)
      .populate('assignedTo', 'name email phone')
      .populate('assignedBy', 'name email')
      .populate('completedReportId');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Inspection task not found.',
      });
    }

    // Role check: An inspector can only view tasks assigned to them
    if (req.user.role === 'inspector' && task.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this task.',
      });
    }

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/tasks/:id
 * Update task details or status
 */
async function updateTask(req, res, next) {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Inspection task not found.',
      });
    }

    // Role-specific constraints
    if (req.user.role === 'inspector') {
      if (task.assignedTo.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You cannot update a task assigned to someone else.',
        });
      }

      // Inspectors can only acknowledge/start tasks
      if (req.body.status) {
        if (!['accepted', 'in_progress'].includes(req.body.status)) {
          return res.status(400).json({
            success: false,
            message: 'Inspectors can only update task status to "accepted" or "in_progress".',
          });
        }
        task.status = req.body.status;
      }
    } else {
      // Supervisor can update any fields
      if (req.body.title) task.title = req.body.title;
      if (req.body.description) task.description = req.body.description;
      if (req.body.priority) task.priority = req.body.priority;
      if (req.body.category) task.category = req.body.category;
      if (req.body.deadline) task.deadline = new Date(req.body.deadline);
      if (req.body.specialInstructions !== undefined) task.specialInstructions = req.body.specialInstructions;
      if (req.body.status) task.status = req.body.status;
      if (req.body.location) {
        task.location = {
          type: 'Point',
          coordinates: req.body.location.coordinates || task.location.coordinates,
          address: req.body.location.address || task.location.address,
          siteName: req.body.location.siteName || task.location.siteName,
        };
      }
    }

    await task.save();

    const updatedTask = await Task.findById(id)
      .populate('assignedTo', 'name email phone')
      .populate('assignedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task: updatedTask,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/tasks/:id/assign
 * Supervisor reassigns task to a different inspector
 */
async function assignTask(req, res, next) {
  try {
    const { id } = req.params;
    const validated = assignTaskSchema.parse(req.body);

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Inspection task not found.',
      });
    }

    const inspector = await User.findOne({
      _id: validated.assignedTo,
      role: 'inspector',
      isActive: true,
    });

    if (!inspector) {
      return res.status(400).json({
        success: false,
        message: 'The selected inspector is invalid or inactive.',
      });
    }

    task.assignedTo = inspector._id;
    task.status = 'assigned';
    await task.save();

    // Notify newly assigned inspector
    await Notification.create({
      userId: inspector._id,
      type: 'task_assigned',
      title: `Reassigned Task: ${task.title}`,
      message: `Inspection at ${task.location.address} has been reassigned to you.`,
      relatedTaskId: task._id,
    });

    const updatedTask = await Task.findById(id)
      .populate('assignedTo', 'name email phone')
      .populate('assignedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: `Task reassigned to ${inspector.name}.`,
      task: updatedTask,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createTask,
  getTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  assignTask,
  DEFAULT_CHECKLISTS,
};
