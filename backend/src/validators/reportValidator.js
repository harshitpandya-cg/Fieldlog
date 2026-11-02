const { z } = require('zod');

const syncReportSchema = z.object({
  clientReportId: z.string().uuid('A valid clientReportId UUID is required for idempotent sync'),
  taskId: z.string().min(1, 'Task ID is required'),
  observations: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(1, 'Observation title is required'),
        category: z.string().optional(),
        description: z.string().min(1, 'Observation description is required'),
        severity: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
        condition: z.string().optional(),
        photos: z.array(z.string()).default([]),
        location: z
          .object({
            latitude: z.number().optional(),
            longitude: z.number().optional(),
            accuracy: z.number().optional(),
          })
          .optional(),
        capturedAt: z.string().optional(),
      })
    )
    .default([]),
  checklist: z
    .array(
      z.object({
        itemId: z.string(),
        text: z.string(),
        status: z.enum(['completed', 'not_completed', 'na']),
        notes: z.string().optional(),
      })
    )
    .default([]),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    accuracy: z.number().optional(),
    address: z.string().optional(),
  }),
  photoUrls: z.array(z.string()).default([]),
  inspectionDate: z.string().optional(),
  synchronizationVersion: z.number().default(1),
});

const reviewReportSchema = z.object({
  reviewStatus: z.enum(['approved', 'rejected'], {
    errorMap: () => ({ message: 'Status must be either approved or rejected' }),
  }),
  supervisorFeedback: z.string().optional(),
}).refine(
  (data) => {
    if (data.reviewStatus === 'rejected') {
      return !!data.supervisorFeedback && data.supervisorFeedback.trim().length >= 5;
    }
    return true;
  },
  {
    message: 'Constructive feedback (at least 5 characters) is mandatory when rejecting a report so the inspector knows how to correct it.',
    path: ['supervisorFeedback'],
  }
);

module.exports = {
  syncReportSchema,
  reviewReportSchema,
};
