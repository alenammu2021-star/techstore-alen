import mongoose from 'mongoose';

export const dbState = {
  isOffline: false
};

const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI;
  
  if (!mongoURI) {
    console.warn('\n======================================================');
    console.warn('WARNING: MONGODB_URI environment variable is missing.');
    console.warn('Falling back to local offline JSON database mode.');
    console.warn('======================================================\n');
    dbState.isOffline = true;
    return;
  }

  try {
    mongoose.set('strictQuery', false);
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('MongoDB connected successfully!');
  } catch (error) {
    console.warn('\n======================================================');
    console.warn('WARNING: Failed to connect to MongoDB.');
    console.warn(`Details: ${error.message}`);
    console.warn('Falling back to local offline JSON database mode.');
    console.warn('======================================================\n');
    dbState.isOffline = true;
  }
};

export default connectDB;
