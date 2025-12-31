// Script to add EmployeeProfile with empId for existing HR user
// Run with: node scripts/addHRProfile.js

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from parent directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';

const addHRProfile = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');

    // Find HR user
    const hrUser = await User.findOne({ role: 'HR' });
    if (!hrUser) {
      console.log('No HR user found');
      process.exit(1);
    }

    console.log('Found HR user:', hrUser.username);

    // Check if profile already exists
    let profile = await EmployeeProfile.findOne({ userId: hrUser._id });
    
    if (profile) {
      // Update existing profile with empId
      profile.basicInfo = profile.basicInfo || {};
      profile.basicInfo.empId = 'EMP011';
      await profile.save();
      console.log('Updated existing HR profile with empId: EMP011');
    } else {
      // Create new profile
      profile = await EmployeeProfile.create({
        userId: hrUser._id,
        basicInfo: {
          empId: 'EMP011'
        },
        verificationStatus: {
          status: 'verified'
        }
      });
      console.log('Created new HR profile with empId: EMP011');
    }

    console.log('Done!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

addHRProfile();
