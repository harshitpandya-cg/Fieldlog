const { z } = require('zod');

const createTaskSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  category: z.enum([
    'road_potholes',
    'drainage_systems',
    'streetlights',
    'public_facilities',
    'construction',
    'general_maintenance',
  ]),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  assignedTo: z.string().min(1, 'Please select an inspector to assign'),
  location: z.object({
    coordinates: z
      .array(z.number())
      .length(2, 'Coordinates must be [longitude, latitude]'),
    address: z.string().min(3, 'Please provide an address or site description'),
    siteName: z.string().optional(),
  }),
  deadline: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Please provide a valid deadline date',
  }),
  specialInstructions: z.string().optional(),
  checklistTemplate: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(2),
        category: z.string().optional(),
        isMandatory: z.boolean().default(true),
      })
    )
    .optional(),
});

const updateTaskSchema = createTaskSchema.partial().extend({
  status: z
    .enum([
      'assigned',
      'accepted',
      'in_progress',
      'submitted',
      'completed',
      'overdue',
      'cancelled',
    ])
    .optional(),
});

const assignTaskSchema = z.object({
  assignedTo: z.string().min(1, 'Inspector ID is required'),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  assignTaskSchema,
};
