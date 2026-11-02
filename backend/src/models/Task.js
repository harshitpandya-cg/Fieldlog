const mongoose = require('mongoose');

const checklistItemSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    isMandatory: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const pointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true,
    },
    // GeoJSON coordinates format is [longitude, latitude]
    coordinates: {
      type: [number = Number],
      required: true,
      validate: {
        validator: function (val) {
          return (
            Array.isArray(val) &&
            val.length === 2 &&
            val[0] >= -180 &&
            val[0] <= 180 &&
            val[1] >= -90 &&
            val[1] <= 90
          );
        },
        message: 'Coordinates must be valid [longitude (-180 to 180), latitude (-90 to 90)]',
      },
    },
    address: {
      type: String,
      required: [true, 'Please provide an inspection location address or landmark'],
      trim: true,
    },
    siteName: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please specify the inspection task title'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide inspection task details and instructions'],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: [
          'road_potholes',
          'drainage_systems',
          'streetlights',
          'public_facilities',
          'construction',
          'general_maintenance',
        ],
        message: '{VALUE} is not a supported inspection category',
      },
      required: true,
      default: 'general_maintenance',
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'critical'],
        message: '{VALUE} is not a valid priority level',
      },
      required: true,
      default: 'medium',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'An inspection task must be assigned to an inspector'],
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'The supervisor who created the task must be recorded'],
    },
    location: {
      type: pointSchema,
      required: true,
    },
    deadline: {
      type: Date,
      required: [true, 'Inspection deadline is required'],
    },
    specialInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: [
          'assigned',
          'accepted',
          'in_progress',
          'submitted',
          'completed',
          'overdue',
          'cancelled',
        ],
        message: '{VALUE} is not a valid task status',
      },
      default: 'assigned',
    },
    checklistTemplate: {
      type: [checklistItemSchema],
      default: [],
    },
    completedReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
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

// 2dsphere index for geospatial proximity queries
taskSchema.index({ 'location.coordinates': '2dsphere' });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ deadline: 1 });

// Helper virtual to check if the task is overdue automatically
taskSchema.virtual('isPastDeadline').get(function () {
  if (this.status === 'completed' || this.status === 'cancelled') return false;
  return new Date() > new Date(this.deadline);
});

const Task = mongoose.model('Task', taskSchema);
module.exports = Task;
