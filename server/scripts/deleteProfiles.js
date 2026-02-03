import mongoose from 'mongoose';
import dotenv from 'dotenv';
import EmployeeProfile from '../models/EmployeeProfile.js';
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

const deleteProfiles = async () => {
  await connectDB();
  
  // Keep profiles linked to these user IDs
  const keepUserIds = [
    '694397de6a9d50175509d1e1', // hr_admin
    '694fe7e8b9c8e916c2213e42'  // rinku_sharma
  ];
  
  try {
    const initialCount = await EmployeeProfile.countDocuments();
    console.log(`Initial Profile Count: ${initialCount}`);

    const result = await EmployeeProfile.deleteMany({
        userId: { $nin: keepUserIds }
    });

    console.log(`Deleted ${result.deletedCount} employee profiles.`);
    
    // Verify remaining
    const remaining = await EmployeeProfile.find({}).populate('userId', 'username');
    console.log('--- Remaining Profiles ---');
    remaining.forEach(p => {
        console.log(`Profile for: ${p.userId?.username || 'Unknown'} - ID: ${p._id}`);
    });
    console.log('--------------------------');

  } catch (error) {
    console.error('Error deleting profiles:', error);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

deleteProfiles();
