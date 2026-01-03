/**
 * Check expected appraisal dates for employees
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import EmployeeProfile from '../models/EmployeeProfile.js';

const checkDates = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const profiles = await EmployeeProfile.find({}, 'basicInfo.empId professionalInfo.doj professionalInfo.expectedAppraisalDate').limit(10);
    
    const today = new Date();
    console.log('Today:', today.toISOString());
    console.log('');
    
    profiles.forEach(p => {
      const empId = p.basicInfo?.empId || 'N/A';
      const doj = p.professionalInfo?.doj;
      const expectedDate = p.professionalInfo?.expectedAppraisalDate;
      
      console.log(`Employee: ${empId}`);
      console.log(`  DOJ: ${doj ? doj.toISOString().split('T')[0] : 'null'}`);
      console.log(`  Expected Appraisal: ${expectedDate ? expectedDate.toISOString().split('T')[0] : 'null'}`);
      if (expectedDate) {
        const isInFuture = new Date(expectedDate) > today;
        console.log(`  Is in future: ${isInFuture}`);
      }
      console.log('');
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkDates();
