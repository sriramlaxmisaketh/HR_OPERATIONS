/**
 * Migration Script: Calculate Expected Appraisal Dates for Existing Employees
 * 
 * This script updates all existing employee profiles with auto-calculated
 * expectedAppraisalDate based on their Date of Joining (DOJ).
 * 
 * Appraisal activates 10 days before the DOJ anniversary each year.
 * 
 * Run: node server/migrations/calculateAppraisalDates.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

// Import EmployeeProfile model
import EmployeeProfile from '../models/EmployeeProfile.js';

/**
 * Calculate next appraisal date based on DOJ (10 days before anniversary)
 * @param {Date} doj - Date of Joining
 * @returns {Date|null} - Next appraisal activation date
 */
const calculateNextAppraisalDate = (doj) => {
  if (!doj) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dojDate = new Date(doj);
  
  // Get DOJ anniversary this year
  let nextAppraisal = new Date(today.getFullYear(), dojDate.getMonth(), dojDate.getDate());
  nextAppraisal.setDate(nextAppraisal.getDate() - 10); // 10 days before anniversary
  
  // If this date is in the past or today, move to next year
  if (nextAppraisal <= today) {
    nextAppraisal.setFullYear(nextAppraisal.getFullYear() + 1);
  }
  
  return nextAppraisal;
};

// Main migration function
const runMigration = async () => {
  console.log('\n========================================');
  console.log('Migration: Calculate Expected Appraisal Dates');
  console.log('========================================\n');
  
  await connectDB();
  
  try {
    // Find all employee profiles with DOJ
    const profiles = await EmployeeProfile.find({
      'professionalInfo.doj': { $exists: true, $ne: null }
    });
    
    console.log(`Found ${profiles.length} employee profiles with DOJ\n`);
    
    let updated = 0;
    let skipped = 0;
    let errors = 0;
    
    for (const profile of profiles) {
      const doj = profile.professionalInfo?.doj;
      const currentAppraisalDate = profile.professionalInfo?.expectedAppraisalDate;
      const empId = profile.basicInfo?.empId || profile._id.toString();
      
      if (!doj) {
        console.log(`[SKIP] ${empId}: No DOJ found`);
        skipped++;
        continue;
      }
      
      const calculatedDate = calculateNextAppraisalDate(doj);
      
      if (!calculatedDate) {
        console.log(`[SKIP] ${empId}: Could not calculate date`);
        skipped++;
        continue;
      }
      
      // Update the profile
      try {
        profile.professionalInfo.expectedAppraisalDate = calculatedDate;
        await profile.save();
        
        const dojStr = new Date(doj).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        const calcStr = calculatedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        const prevStr = currentAppraisalDate 
          ? new Date(currentAppraisalDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
          : '(none)';
        
        console.log(`[OK] ${empId}: DOJ ${dojStr} -> Appraisal ${calcStr} (was: ${prevStr})`);
        updated++;
      } catch (err) {
        console.error(`[ERROR] ${empId}: ${err.message}`);
        errors++;
      }
    }
    
    console.log('\n========================================');
    console.log('Migration Summary');
    console.log('========================================');
    console.log(`Total Profiles: ${profiles.length}`);
    console.log(`Updated: ${updated}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Errors: ${errors}`);
    console.log('========================================\n');
    
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
    process.exit(0);
  }
};

// Run the migration
runMigration();
