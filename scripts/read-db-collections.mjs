// scripts/read-db-collections.mjs
import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('Error: MONGODB_URI environment variable is not set. Run with: node --env-file=.env scripts/read-db-collections.mjs');
  process.exit(1);
}

async function inspectDatabase() {
  try {
    console.log('Connecting to database...');
    // Connect without logging the URI to protect credentials
    await mongoose.connect(uri, {
      bufferCommands: false,
    });
    console.log('Connected successfully.\n');

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    if (collections.length === 0) {
      console.log('No collections found in this database.');
      return;
    }

    console.log(`Found ${collections.length} collection(s):\n`);
    console.log('------------------------------------------------------------');
    console.log(String('Collection Name').padEnd(30) + 'Document Count');
    console.log('------------------------------------------------------------');

    for (const col of collections) {
      const name = col.name;
      const count = await db.collection(name).countDocuments();
      console.log(name.padEnd(30) + count);
    }
    console.log('------------------------------------------------------------\n');

  } catch (error) {
    console.error('Database connection or query failed:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from database.');
  }
}

inspectDatabase();
