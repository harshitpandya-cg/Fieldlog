const mongoose = require('mongoose');

const observationSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Observation title is required'],
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    description: {
      type: String,
      required: [true, 'Please provide detailed description of the observation'],
      trim: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    condition: {
      type: String,
      trim: true,
      default: 'Fair',
    },
    photos: {
      type: [String],
      default: [],
    },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
      accuracy: { type: Number, default: 0 },
    },
    capturedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const checklistResponseSchema = new mongoose.Schema(
  {
    itemId: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['completed', 'not_completed', 'na'],
      required: true,
      default: 'not_completed',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    clientReportId: {
      type: String,
      required: [true, 'clientReportId (UUID) is mandatory for offline sync idempotency'],
      unique: true,
      index: true,
      trim: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: [true, 'Report must be linked to a valid inspection task'],
      index: true,
    },
    inspectorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Inspector who filed the report is required'],
      index: true,
    },
    observations: {
      type: [observationSchema],
      default: [],
    },
    checklist: {
      type: [checklistResponseSchema],
      default: [],
    },
    location: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      accuracy: { type: Number, default: 0 },
      address: { type: String, default: '' },
    },
    photoUrls: {
      type: [String],
      default: [],
    },
    inspectionDate: {
      type: Date,
      default: Date.now,
    },
    synchronizationVersion: {
      type: Number,
      default: 1,
    },
    reviewStatus: {
      type: String,
      enum: {
        values: ['draft', 'submitted', 'under_review', 'approved', 'rejected'],
        message: '{VALUE} is not a valid review status',
      },
      default: 'submitted',
      index: true,
    },
    supervisorFeedback: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

reportSchema.index({ taskId: 1, inspectorId: 1 });
reportSchema.index({ reviewStatus: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);
module.exports = Report;
