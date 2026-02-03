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

const findEmployeeProfiles = async () => {
  await connectDB();
  
  const keepUserIds = [
    '694397de6a9d50175509d1e1', // hr_admin
    '694fe7e8b9c8e916c2213e42'  // rinku_sharma
  ];
  
  try {
    console.log('--- Finding EmployeeProfiles for Preserved Users ---');
    
    // Find profiles linked to the preserved users
    const profiles = await EmployeeProfile.find({
        userId: { $in: keepUserIds }
    }).populate('userId', 'username role');
    
    if (profiles.length > 0) {
        profiles.forEach(p => {
            console.log(`FOUND ProfileID: ${p._id} | User: ${p.userId.username} (${p.userId.role}) | Name: ${p.basicInfo?.name}`);
        });
    } else {
        console.log("No EmployeeProfiles found for the preserved user IDs.");
    }
    
    console.log('--------------------------------------------------');

    // Also count total profiles to see scale of cleanup
    const total = await EmployeeProfile.countDocuments();
    console.log(`Total EmployeeProfiles in DB: ${total}`);

  } catch (error) {
    console.error('Error finding profiles:', error);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

findEmployeeProfiles();
