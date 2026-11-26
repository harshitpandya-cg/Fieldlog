const Report = require('../models/Report');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { syncReportSchema, reviewReportSchema } = require('../validators/reportValidator');

/**
 * POST /api/v1/reports/sync
 * Idempotent offline synchronization endpoint.
 * Accepts client-generated UUID `clientReportId` to safely prevent duplicate submissions.
 */
async function syncReport(req, res, next) {
  try {
    const validatedData = syncReportSchema.parse(req.body);

    // Verify task exists
    const task = await Task.findById(validatedData.taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'The inspection task associated with this report could not be found.',
      });
    }

    // Authorization: Verify the report is being synced by the assigned inspector
    if (task.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to submit reports for this inspection task.',
      });
    }

    // Check if report already exists via clientReportId (Idempotency)
    let report = await Report.findOne({ clientReportId: validatedData.clientReportId });

    if (report) {
      // If client is sending an updated version (e.g., after addressing rejection)
      if (validatedData.synchronizationVersion > report.synchronizationVersion) {
        report.observations = validatedData.observations;
        report.checklist = validatedData.checklist;
        report.location = validatedData.location;
        report.photoUrls = validatedData.photoUrls;
        report.synchronizationVersion = validatedData.synchronizationVersion;
        report.reviewStatus = 'submitted'; // Reset to submitted for supervisor review
        report.updatedAt = new Date();
        await report.save();

        task.status = 'submitted';
        await task.save();

        // Broadcast notification to all active command supervisors
        const supervisors = await User.find({ role: 'supervisor', isActive: true });
        const targetSupervisorIds = new Set();
        if (task.assignedBy) targetSupervisorIds.add(task.assignedBy.toString());
        supervisors.forEach((s) => targetSupervisorIds.add(s._id.toString()));

        for (const sId of targetSupervisorIds) {
          await Notification.create({
            userId: sId,
            type: 'report_submitted',
            title: `Updated Inspection Report: ${task.title}`,
            message: `${req.user.name} submitted revised inspection report for ${task.location?.address || 'Site'}.`,
            relatedTaskId: task._id,
            relatedReportId: report._id,
          });
        }

        return res.status(200).json({
          success: true,
          message: 'Inspection report updated and synchronized.',
          report,
          isDuplicate: false,
        });
      }

      // If already synced and no newer version, acknowledge safely without duplicating
      return res.status(200).json({
        success: true,
        message: 'This report is already synchronized on the server.',
        report,
        isDuplicate: true,
      });
    }

    // Create new report
    report = new Report({
      clientReportId: validatedData.clientReportId,
      taskId: task._id,
      inspectorId: req.user._id,
      observations: validatedData.observations,
      checklist: validatedData.checklist,
      location: validatedData.location,
      photoUrls: validatedData.photoUrls,
      inspectionDate: validatedData.inspectionDate ? new Date(validatedData.inspectionDate) : new Date(),
      synchronizationVersion: validatedData.synchronizationVersion,
      reviewStatus: 'submitted',
    });

    await report.save();

    // Update task status and link report
    task.status = 'submitted';
    task.completedReportId = report._id;
    await task.save();

    // Broadcast notification to all active command supervisors
    const supervisors = await User.find({ role: 'supervisor', isActive: true });
    const targetSupervisorIds = new Set();
    if (task.assignedBy) targetSupervisorIds.add(task.assignedBy.toString());
    supervisors.forEach((s) => targetSupervisorIds.add(s._id.toString()));

    for (const sId of targetSupervisorIds) {
      await Notification.create({
        userId: sId,
        type: 'report_submitted',
        title: `New Report Submitted: ${task.title}`,
        message: `${req.user.name} completed inspection at ${task.location?.address || 'Site'} with ${validatedData.observations.length} observations.`,
        relatedTaskId: task._id,
        relatedReportId: report._id,
      });
    }

    const populatedReport = await Report.findById(report._id)
      .populate('inspectorId', 'name email phone department')
      .populate('taskId');

    return res.status(201).json({
      success: true,
      message: 'Inspection report synchronized successfully.',
      report: populatedReport,
      isDuplicate: false,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/reports
 * List reports with filtering (Supervisors see team reports, Inspectors see own)
 */
async function getReports(req, res, next) {
  try {
    const { status, inspectorId, taskId, dateFrom, dateTo } = req.query;

    const query = {};

    if (req.user.role === 'inspector') {
      query.inspectorId = req.user._id;
    } else if (inspectorId) {
      query.inspectorId = inspectorId;
    }

    if (status) query.reviewStatus = status;
    if (taskId) query.taskId = taskId;

    if (dateFrom || dateTo) {
      query.inspectionDate = {};
      if (dateFrom) query.inspectionDate.$gte = new Date(dateFrom);
      if (dateTo) query.inspectionDate.$lte = new Date(dateTo);
    }

    const reports = await Report.find(query)
      .populate('inspectorId', 'name email phone department')
      .populate('taskId', 'title category priority location deadline status')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/reports/:id
 * Retrieve full details of a specific report
 */
async function getReportById(req, res, next) {
  try {
    const { id } = req.params;

    const report = await Report.findById(id)
      .populate('inspectorId', 'name email phone department')
      .populate({
        path: 'taskId',
        populate: { path: 'assignedBy', select: 'name email' },
      })
      .populate('reviewedBy', 'name email');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Inspection report not found.',
      });
    }

    // Role check: Inspector can only view their own reports
    if (req.user.role === 'inspector' && report.inspectorId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view reports filed by other inspectors.',
      });
    }

    return res.status(200).json({
      success: true,
      report,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/reports/:id/review
 * Supervisor approves or rejects inspection report with feedback
 */
async function reviewReport(req, res, next) {
  try {
    const { id } = req.params;
    const validatedData = reviewReportSchema.parse(req.body);

    const report = await Report.findById(id).populate('taskId');
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Inspection report not found.',
      });
    }

    report.reviewStatus = validatedData.reviewStatus;
    report.supervisorFeedback = validatedData.supervisorFeedback || '';
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();

    await report.save();

    // Update parent task based on review decision
    const task = await Task.findById(report.taskId._id || report.taskId);
    if (task) {
      if (validatedData.reviewStatus === 'approved') {
        task.status = 'completed';
      } else if (validatedData.reviewStatus === 'rejected') {
        task.status = 'in_progress'; // Set back to in_progress so inspector can make corrections
      }
      await task.save();
    }

    // Send constructive notification to inspector
    const isApproved = validatedData.reviewStatus === 'approved';
    await Notification.create({
      userId: report.inspectorId,
      type: isApproved ? 'report_approved' : 'report_rejected',
      title: isApproved
        ? `Report Approved: ${task ? task.title : 'Inspection'}`
        : `Corrections Needed: ${task ? task.title : 'Inspection'}`,
      message: isApproved
        ? `Your report for ${task?.location?.address || 'the inspection'} has been verified and approved by ${req.user.name}.`
        : `Supervisor ${req.user.name} reviewed your report and requested changes: "${validatedData.supervisorFeedback}"`,
      relatedTaskId: task ? task._id : null,
      relatedReportId: report._id,
    });

    const populatedReport = await Report.findById(id)
      .populate('inspectorId', 'name email phone department')
      .populate('taskId')
      .populate('reviewedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: isApproved
        ? 'Inspection report approved successfully.'
        : 'Inspection report marked for corrections. The inspector has been notified.',
      report: populatedReport,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  syncReport,
  getReports,
  getReportById,
  reviewReport,
};
