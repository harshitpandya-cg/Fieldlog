const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const rateLimit = require('express-rate-limit');

const { errorHandler } = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const inspectorRoutes = require('./routes/inspectorRoutes');
const taskRoutes = require('./routes/taskRoutes');
const reportRoutes = require('./routes/reportRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();

// Security HTTP headers (configured to allow cross-origin image embedding)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration (allow requests from mobile apps and web clients)
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request body parsers
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Serve uploaded inspection images statically
const uploadDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadDir));

// Rate limiting (generous for field operations & batch offline syncing)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per 15 minutes
  message: {
    success: false,
    message: 'Too many requests received from this device. Please slow down and try again shortly.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// Root landing endpoint (friendly verification for browser & connectivity checks)
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    platform: 'FieldLog — Smart Field Inspection & Reporting Platform',
    version: '58.0.5',
    status: 'Operational',
    timestamp: new Date().toISOString(),
    api: '/api/v1',
    endpoints: {
      health: 'GET /api/v1/health',
      register: 'POST /api/v1/auth/register',
      login: 'POST /api/v1/auth/login',
      tasks: 'GET /api/v1/tasks/my-tasks',
      sync: 'POST /api/v1/reports/sync',
    },
  });
});

// Health check endpoint
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    platform: 'FieldLog — Smart Field Inspection & Reporting Platform',
    version: '58.0.5',
    status: 'Operational',
    timestamp: new Date().toISOString(),
  });
});

// Mount versioned API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/inspectors', inspectorRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/uploads', uploadRoutes);

// Human-friendly 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `The endpoint ${req.method} ${req.originalUrl} does not exist on FieldLog API.`,
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
