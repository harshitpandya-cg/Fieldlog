const User = require('../models/User');
const Task = require('../models/Task');
const Report = require('../models/Report');

/**
 * GET /api/v1/inspectors
 * List all inspectors with operational workload metrics
 */
async function getInspectors(req, res, next) {
  try {
    const { search, isActive } = req.query;

    const query = { role: 'inspector' };

    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
      ];
    }

    const inspectors = await User.find(query).sort({ createdAt: -1 });

    // Aggregate task and report statistics for each inspector
    const inspectorIds = inspectors.map((i) => i._id);

    const taskStats = await Task.aggregate([
      { $match: { assignedTo: { $in: inspectorIds } } },
      {
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          inProgressTasks: {
            $sum: {
              $cond: [
                { $in: ['$status', ['in_progress', 'accepted', 'submitted']] },
                1,
                0,
              ],
            },
          },
          overdueTasks: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $not: [{ $in: ['$status', ['completed', 'cancelled']] }] },
                    { $lt: ['$deadline', new Date()] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const statsMap = new Map();
    taskStats.forEach((s) => {
      statsMap.set(s._id.toString(), s);
    });

    const enrichedInspectors = inspectors.map((inspector) => {
      const stats = statsMap.get(inspector._id.toString()) || {
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        overdueTasks: 0,
      };

      return {
        ...inspector.toJSON(),
        stats: {
          totalTasks: stats.totalTasks,
          completedTasks: stats.completedTasks,
          inProgressTasks: stats.inProgressTasks,
          overdueTasks: stats.overdueTasks,
        },
      };
    });

    return res.status(200).json({
      success: true,
      count: enrichedInspectors.length,
      inspectors: enrichedInspectors,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/inspectors/:id
 * Get details of a single inspector with their active and past inspection tasks
 */
async function getInspectorById(req, res, next) {
  try {
    const { id } = req.params;

    const inspector = await User.findOne({ _id: id, role: 'inspector' });
    if (!inspector) {
      return res.status(404).json({
        success: false,
        message: 'Inspector profile not found.',
      });
    }

    const tasks = await Task.find({ assignedTo: id }).sort({ deadline: 1 });
    const reports = await Report.find({ inspectorId: id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      inspector: inspector.toJSON(),
      tasks,
      reports,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/inspectors/:id
 * Update inspector info (name, phone, department, isActive)
 */
async function updateInspector(req, res, next) {
  try {
    const { id } = req.params;
    const { name, phone, department, isActive } = req.body;

    const inspector = await User.findOne({ _id: id, role: 'inspector' });
    if (!inspector) {
      return res.status(404).json({
        success: false,
        message: 'Inspector profile not found.',
      });
    }

    if (name) inspector.name = name;
    if (phone !== undefined) inspector.phone = phone;
    if (department !== undefined) inspector.department = department;
    if (isActive !== undefined) inspector.isActive = isActive;

    await inspector.save();

    return res.status(200).json({
      success: true,
      message: 'Inspector profile updated successfully.',
      inspector: inspector.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getInspectors,
  getInspectorById,
  updateInspector,
};
