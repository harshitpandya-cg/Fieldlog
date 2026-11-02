const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

/**
 * Connect to MongoDB with automatic fallback.
 * 
 * If a local or remote MongoDB instance is available via MONGO_URI, we connect directly.
 * If not, we spin up an embedded MongoDB instance using the pre-installed mongod binary
 * or MongoMemoryServer scoped strictly within the project workspace data directory.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fieldlog';

  try {
    // Attempt standard connection with a short 2-second timeout
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[Database] Connected successfully to MongoDB at ${uri}`);
    return;
  } catch (initialErr) {
    console.warn(`[Database] Standalone MongoDB connection bypassed (${initialErr.message}).`);
    console.log('[Database] Activating zero-config embedded MongoDB engine...');
  }

  try {
    const dataDir = path.join(__dirname, '../../data');
    const embeddedDbDir = path.join(dataDir, 'embedded-db');
    const mongoBinDir = path.join(dataDir, 'mongo-bin');

    if (!fs.existsSync(embeddedDbDir)) {
      fs.mkdirSync(embeddedDbDir, { recursive: true });
    }
    if (!fs.existsSync(mongoBinDir)) {
      fs.mkdirSync(mongoBinDir, { recursive: true });
    }

    process.env.MONGOMS_DOWNLOAD_DIR = mongoBinDir;
    const localMongod = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
    if (fs.existsSync(localMongod)) {
      process.env.MONGOMS_SYSTEM_BINARY = localMongod;
    }

    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({
      instance: {
        dbName: 'fieldlog',
        dbPath: embeddedDbDir,
      },
    });

    const memoryUri = mongod.getUri();
    await mongoose.connect(memoryUri);
    console.log(`[Database] Embedded MongoDB engine initialized and connected at ${memoryUri}`);
  } catch (memErr) {
    console.error('[Database] Critical: Unable to initialize embedded MongoDB engine:', memErr.message);
    throw memErr;
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('[Database] MongoDB connection disconnected.');
  });
}

module.exports = { connectDB };
