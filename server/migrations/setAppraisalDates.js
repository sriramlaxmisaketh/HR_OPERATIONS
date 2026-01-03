/**
 * Migration Script: Set Expected Appraisal Date for Existing Employees
 * 
 * Rule: Expected Appraisal Date = DOJ + 1 year - 10 days
 * 
 * Run with: node server/migrations/setAppraisalDates.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import EmployeeProfile from '../models/EmployeeProfile.js';

const setAppraisalDates = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all employee profiles that have a DOJ but no expectedAppraisalDate
    const profiles = await EmployeeProfile.find({
      'professionalInfo.doj': { $exists: true, $ne: null },
      $or: [
        { 'professionalInfo.expectedAppraisalDate': { $exists: false } },
        { 'professionalInfo.expectedAppraisalDate': null }
      ]
    });

    console.log(`Found ${profiles.length} employees without an expected appraisal date.`);

    let updatedCount = 0;

    for (const profile of profiles) {
      const doj = profile.professionalInfo.doj;
      
      if (!doj) {
        console.log(`Skipping profile ${profile._id} - no DOJ`);
        continue;
      }

      // Calculate: DOJ + 1 year - 10 days
      const expectedDate = new Date(doj);
      expectedDate.setFullYear(expectedDate.getFullYear() + 1);
      expectedDate.setDate(expectedDate.getDate() - 10);

      profile.professionalInfo.expectedAppraisalDate = expectedDate;
      await profile.save();

      console.log(`Updated ${profile.basicInfo?.empId || profile._id}: DOJ ${doj.toISOString().split('T')[0]} -> Appraisal Date ${expectedDate.toISOString().split('T')[0]}`);
      updatedCount++;
    }

    console.log(`\nMigration complete. Updated ${updatedCount} employee profiles.`);

  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

setAppraisalDates();
