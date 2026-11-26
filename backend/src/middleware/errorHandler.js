/**
 * Human-Friendly Centralized Error Handling Middleware
 * 
 * Translates low-level technical errors and validation exceptions into 
 * respectful, readable, and actionable messages for the end user and client apps.
 */
function errorHandler(err, req, res, next) {
  console.error('[Error Occurred]', {
    method: req.method,
    path: req.originalUrl,
    message: err.message,
    name: err.name,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Handle Zod Validation Errors
  if (err.name === 'ZodError') {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));

    const friendlyDetail = formattedErrors.map((e) => `${e.field}: ${e.message}`).join(', ');

    return res.status(400).json({
      success: false,
      message: friendlyDetail
        ? `Invalid or incomplete information: ${friendlyDetail}`
        : 'Some of the provided information is invalid or incomplete.',
      errors: formattedErrors,
    });
  }

  // Handle Mongoose Duplicate Key Error (E11000)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'entry';
    return res.status(409).json({
      success: false,
      message: `A record with this ${duplicateField} already exists. Please use a unique value.`,
    });
  }

  // Handle Mongoose CastError (e.g. invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid format for resource identifier (${err.path}).`,
    });
  }

  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'The uploaded photo exceeds the 15MB file size limit. Please choose a smaller image.',
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }

  // Default server error fallback
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Something unexpected happened on our end. Please try again in a few moments.',
  });
}

module.exports = { errorHandler };
