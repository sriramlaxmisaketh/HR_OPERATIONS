import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const deleteUsers = async () => {
  await connectDB();

  const keepIds = [
    '694397de6a9d50175509d1e1', // hr_admin
    '694fe7e8b9c8e916c2213e42'  // rinku_sharma
  ];

  try {
    // Verify backup count before delete
    const initialCount = await User.countDocuments();
    console.log(`Initial User Count: ${initialCount}`);

    // Perform deletion
    const result = await User.deleteMany({
      _id: { $nin: keepIds }
    });

    console.log(`Deleted ${result.deletedCount} users.`);
    
    // Verify remaining
    const remainingUsers = await User.find({});
    console.log('--- Remaining Users ---');
    remainingUsers.forEach(u => {
      console.log(`${u.username} (${u.role}) - ID: ${u._id}`);
    });
    console.log('-----------------------');

  } catch (error) {
    console.error('Error deleting users:', error);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

deleteUsers();
