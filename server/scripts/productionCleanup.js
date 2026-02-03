import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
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

import HRProfile from '../models/HRProfile.js';

const productionCleanup = async () => {
  await connectDB();

  try {
    const keepUserIds = [];
    const keepUsernames = [];

    // 1. Identify Users by Username
    const targetUsernames = [
        'rinku_sharma', 
        'hr_admin', 
        'rinku_sharma', // duplicate handling is fine
        'admin HR',
        'Sonathi Tharun'
    ];
    
    const keepUsersByName = await User.find({
        username: { $in: targetUsernames.map(name => new RegExp(`^${name}$`, 'i')) }
    });

    keepUsersByName.forEach(u => {
        keepUserIds.push(u._id.toString());
        keepUsernames.push(u.username);
    });

    // 2. Identify Users by Employee ID (EMP011)
    const targetEmpId = 'EMP011';
    
    // Check EmployeeProfile
    const empProfile = await EmployeeProfile.findOne({ 'basicInfo.empId': targetEmpId });
    if (empProfile && empProfile.userId) {
        keepUserIds.push(empProfile.userId.toString());
        keepUsernames.push(`User for ${targetEmpId} (EmployeeProfile)`);
    }

    // Check HRProfile
    const hrProfile = await HRProfile.findOne({ 'professionalInfo.employeeId': targetEmpId });
    if (hrProfile && hrProfile.userId) {
        keepUserIds.push(hrProfile.userId.toString());
        keepUsernames.push(`User for ${targetEmpId} (HRProfile)`);
    }

    if (keepUserIds.length === 0) {
        console.error("CRITICAL: No matching users found to keep. Aborting.");
        process.exit(1);
    }

    // Deduplicate IDs
    const uniqueKeepIds = [...new Set(keepUserIds)];
    
    console.log('--- Preserving Users ---');
    console.log(keepUsernames);
    console.log('IDs:', uniqueKeepIds);
    console.log('------------------------');

    // 3. Delete Other Users
    const userDeleteResult = await User.deleteMany({
        _id: { $nin: uniqueKeepIds }
    });
    console.log(`Deleted ${userDeleteResult.deletedCount} users.`);

    // 4. Delete Profiles linked to deleted users
    const profileDeleteResult = await EmployeeProfile.deleteMany({
        userId: { $nin: uniqueKeepIds }
    });
    console.log(`Deleted ${profileDeleteResult.deletedCount} employee profiles.`);
    
    // Also clean HR Profiles if they aren't kept
    const hrProfileDeleteResult = await HRProfile.deleteMany({
        userId: { $nin: uniqueKeepIds }
    });
    console.log(`Deleted ${hrProfileDeleteResult.deletedCount} HR profiles.`);

    // 5. Verify Remaining
    const remainingUsers = await User.find({}, 'username role');
    console.log(`\nRemaining Users (${remainingUsers.length}):`);
    remainingUsers.forEach(u => console.log(`- ${u.username} [${u.role}]`));

  } catch (error) {
    console.error('Cleanup Error:', error);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

productionCleanup();
