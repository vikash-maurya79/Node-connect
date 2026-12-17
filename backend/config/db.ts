import mongoose from 'mongoose';
import { env } from './env';

let mongoConnected = false;

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri) {
    console.log('[Node-Connect DB] MONGODB_URI not set — using local persistent JSON store (/data/node-connect-db.json)');
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = true;
    console.log('[Node-Connect DB] Connected to MongoDB via Mongoose');
    return true;
  } catch (err) {
    console.warn('[Node-Connect DB] MongoDB connection failed, falling back to local persistent JSON store:', (err as Error).message);
    mongoConnected = false;
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}
