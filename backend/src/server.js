require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

async function startServer() {
  try {
    console.log('--------------------------------------------------');
    console.log('   FieldLog API — Smart Field Inspection Platform  ');
    console.log('--------------------------------------------------');
    
    // Connect to database (with automatic in-memory fallback if local mongod is down)
    await connectDB();

    const server = http.createServer(app);

    server.listen(PORT, HOST, () => {
      console.log(`[Server] FieldLog API running on:`);
      console.log(`  - Local:   http://localhost:${PORT}`);
      console.log(`  - Network: http://192.168.1.81:${PORT}`);
      console.log(`  - Health:  http://localhost:${PORT}/api/v1/health`);
      console.log('--------------------------------------------------');
    });

    // Graceful shutdown
    const handleShutdown = (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        console.log('[Server] HTTP connections closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
    process.on('SIGINT', () => handleShutdown('SIGINT'));
  } catch (err) {
    console.error('[Server] Fatal error during startup:', err);
    process.exit(1);
  }
}

startServer();
