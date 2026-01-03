/**
 * Migration Script: Update Expected Appraisal Dates to Next Cycle
 * 
 * Rule: If expected date is in the past, roll it forward to the next year
 * Expected Appraisal Date = DOJ anniversary - 10 days (in the future)
 * 
 * Run with: node server/migrations/updateAppraisalDates.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import EmployeeProfile from '../models/EmployeeProfile.js';

const getNextAppraisalDate = (doj) => {
  if (!doj) return null;
  
  const today = new Date();
  const dojDate = new Date(doj);
  
  // Get DOJ anniversary this year (month and day from DOJ, but current year)
  let nextAppraisal = new Date(today.getFullYear(), dojDate.getMonth(), dojDate.getDate());
  
  // Subtract 10 days (appraisal starts 10 days before anniversary)
  nextAppraisal.setDate(nextAppraisal.getDate() - 10);
  
  // If this date is in the past, move to next year
  if (nextAppraisal <= today) {
    nextAppraisal.setFullYear(nextAppraisal.getFullYear() + 1);
  }
  
  return nextAppraisal;
};

const updateAppraisalDates = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const today = new Date();
    console.log('Today:', today.toISOString());

    // Find all employee profiles with a DOJ
    const profiles = await EmployeeProfile.find({
      'professionalInfo.doj': { $exists: true, $ne: null }
    });

    console.log(`Found ${profiles.length} employees with DOJ.`);

    let updatedCount = 0;

    for (const profile of profiles) {
      const doj = profile.professionalInfo.doj;
      const currentExpected = profile.professionalInfo.expectedAppraisalDate;
      
      // Calculate the next future appraisal date
      const nextAppraisalDate = getNextAppraisalDate(doj);

      if (nextAppraisalDate) {
        profile.professionalInfo.expectedAppraisalDate = nextAppraisalDate;
        await profile.save();

        console.log(`Updated ${profile.basicInfo?.empId || profile._id}:`);
        console.log(`  DOJ: ${doj.toISOString().split('T')[0]}`);
        console.log(`  Old Expected: ${currentExpected ? currentExpected.toISOString().split('T')[0] : 'null'}`);
        console.log(`  New Expected: ${nextAppraisalDate.toISOString().split('T')[0]}`);
        updatedCount++;
      }
    }

    console.log(`\nMigration complete. Updated ${updatedCount} employee profiles.`);

  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

updateAppraisalDates();
