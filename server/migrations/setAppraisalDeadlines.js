/**
 * Migration Script: Set deadlines for already-active appraisals
 * 
 * For appraisals that are active but don't have a deadline,
 * set the deadline to activatedAt + 15 days (or today + 15 days if no activatedAt)
 * 
 * Run with: node server/migrations/setAppraisalDeadlines.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import EmployeeProfile from '../models/EmployeeProfile.js';

const setDeadlines = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find active appraisals without a deadline
    const profiles = await EmployeeProfile.find({
      'appraisalStatus.isActive': true,
      $or: [
        { 'appraisalStatus.deadline': { $exists: false } },
        { 'appraisalStatus.deadline': null }
      ]
    });

    console.log(`Found ${profiles.length} active appraisals without deadlines`);

    for (const profile of profiles) {
      const activatedAt = profile.appraisalStatus?.activatedAt || new Date();
      const deadline = new Date(activatedAt);
      deadline.setDate(deadline.getDate() + 15);

      profile.appraisalStatus.deadline = deadline;
      profile.appraisalStatus.status = profile.appraisalStatus.status || 'active';
      
      await profile.save();
      console.log(`Set deadline for ${profile.basicInfo?.empId || profile._id}: ${deadline.toISOString()}`);
    }

    console.log(`\nMigration complete. Updated ${profiles.length} appraisals.`);

  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

setDeadlines();
