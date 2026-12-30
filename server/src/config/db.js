import mongoose from 'mongoose';

// Connects to MongoDB using the private link stored in .env.
export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is empty. Add your MongoDB link to server/.env');
  }

  await mongoose.connect(uri, {
    dbName: 'fixlog',
    // Give up after 10 seconds instead of the default 30.
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
}
