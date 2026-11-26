const { z } = require('zod');

const createTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(150),
  description: z.string().optional().default('Standard infrastructure safety inspection.'),
  category: z.string().optional().default('general_maintenance'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  assignedTo: z.string().min(1, 'Please select an inspector to assign'),
  location: z.object({
    coordinates: z
      .array(z.number())
      .length(2, 'Coordinates must be [longitude, latitude]')
      .optional()
      .default([72.5714, 23.0225]),
    address: z.string().min(1, 'Please provide an address or area name').default('Infrastructure Site'),
    siteName: z.string().optional().default(''),
  }),
  deadline: z.string().optional().default(() => new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()),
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
