/**
 * Appraisal Scheduler
 * 
 * Runs daily to:
 * 1. Auto-unlock appraisals on expected date
 * 2. Send deadline warning notifications
 * 3. Auto-close missed appraisals after 15 days
 * 4. Send notifications to HODs
 */

import cron from 'node-cron';
import EmployeeProfile from '../models/EmployeeProfile.js';
import User from '../models/User.js';
import { createNotification } from '../controllers/notificationController.js';

// Helper to get start of day
const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

// Helper to calculate next appraisal date (DOJ anniversary - 10 days)
const getNextAppraisalDate = (doj) => {
  if (!doj) return null;
  
  const today = new Date();
  const dojDate = new Date(doj);
  
  let nextAppraisal = new Date(today.getFullYear(), dojDate.getMonth(), dojDate.getDate());
  nextAppraisal.setDate(nextAppraisal.getDate() - 10);
  
  if (nextAppraisal <= today) {
    nextAppraisal.setFullYear(nextAppraisal.getFullYear() + 1);
  }
  
  return nextAppraisal;
};

// Auto-unlock appraisals on expected date
const autoUnlockAppraisals = async () => {
  console.log('[Scheduler] Running auto-unlock appraisals job...');
  
  try {
    const today = getStartOfDay();
    const tomorrow = getStartOfDay();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const profiles = await EmployeeProfile.find({
      'professionalInfo.expectedAppraisalDate': {
        $gte: today,
        $lt: tomorrow
      },
      'appraisalStatus.status': { $in: ['pending', null, undefined] }
    }).populate('userId');
    
    console.log(`[Scheduler] Found ${profiles.length} profiles to auto-unlock`);
    
    for (const profile of profiles) {
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 15);
      
      profile.appraisalStatus = {
        isActive: true,
        activatedAt: new Date(),
        activatedBy: null,
        deadline: deadline,
        status: 'active',
        autoActivated: true
      };
      await profile.save();
      
      console.log(`[Scheduler] Auto-unlocked appraisal for ${profile.basicInfo?.empId || profile._id}`);
      
      if (profile.userId?._id) {
        try {
          await createNotification({
            recipient: profile.userId._id,
            type: 'appraisal',
            title: '🎯 Appraisal Unlocked!',
            message: `Your appraisal form is now available. Please complete it by ${deadline.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })} (15 days).`,
            link: '/employee-profile'
          });
        } catch (notifyErr) {
          console.error('[Scheduler] Failed to notify employee:', notifyErr);
        }
      }
    }
    
    console.log(`[Scheduler] Auto-unlock complete. Activated ${profiles.length} appraisals.`);
  } catch (error) {
    console.error('[Scheduler] Auto-unlock error:', error);
  }
};

// Send deadline warnings to employees
const sendDeadlineWarnings = async () => {
  console.log('[Scheduler] Running deadline warning job...');
  
  try {
    const today = getStartOfDay();
    
    // Find active appraisals with deadlines
    const profiles = await EmployeeProfile.find({
      'appraisalStatus.isActive': true,
      'appraisalStatus.status': 'active',
      'appraisalStatus.deadline': { $exists: true }
    }).populate('userId');
    
    console.log(`[Scheduler] Checking ${profiles.length} active appraisals for deadline warnings`);
    
    for (const profile of profiles) {
      const deadline = new Date(profile.appraisalStatus.deadline);
      const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
      
      // Send warnings on specific days
      if ([5, 2, 1].includes(daysLeft) && profile.userId?._id) {
        const urgency = daysLeft === 1 ? '🚨 FINAL WARNING' : (daysLeft === 2 ? '⚠️ URGENT' : '⏰ Reminder');
        const emoji = daysLeft === 1 ? '🚨' : (daysLeft === 2 ? '⚠️' : '⏰');
        
        try {
          await createNotification({
            recipient: profile.userId._id,
            type: daysLeft === 1 ? 'warning' : 'info',
            title: `${emoji} ${daysLeft} Day${daysLeft > 1 ? 's' : ''} Left for Appraisal!`,
            message: `Your appraisal form deadline is ${deadline.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}. Please complete it to avoid closure.`,
            link: '/employee-profile'
          });
          console.log(`[Scheduler] Sent ${daysLeft}-day warning to ${profile.basicInfo?.empId || profile._id}`);
        } catch (notifyErr) {
          console.error('[Scheduler] Failed to send deadline warning:', notifyErr);
        }
      }
    }
    
    console.log('[Scheduler] Deadline warnings complete.');
  } catch (error) {
    console.error('[Scheduler] Deadline warning error:', error);
  }
};

// Auto-close missed appraisals (deadline passed)
const autoCloseMissedAppraisals = async () => {
  console.log('[Scheduler] Running auto-close missed appraisals job...');
  
  try {
    const today = getStartOfDay();
    
    // Find appraisals where deadline has passed and status is still 'active'
    const profiles = await EmployeeProfile.find({
      'appraisalStatus.isActive': true,
      'appraisalStatus.status': 'active',
      'appraisalStatus.deadline': { $lt: today }
    }).populate('userId');
    
    console.log(`[Scheduler] Found ${profiles.length} missed appraisals to close`);
    
    for (const profile of profiles) {
      const doj = profile.professionalInfo?.doj;
      
      // Calculate next year's appraisal date
      const nextAppraisalDate = getNextAppraisalDate(doj);
      
      // Close the current appraisal
      profile.appraisalStatus = {
        isActive: false,
        activatedAt: profile.appraisalStatus.activatedAt,
        activatedBy: profile.appraisalStatus.activatedBy,
        status: 'closed_missed',
        closedAt: new Date()
      };
      
      // Set next year's expected date
      if (nextAppraisalDate) {
        profile.professionalInfo.expectedAppraisalDate = nextAppraisalDate;
      }
      
      await profile.save();
      
      console.log(`[Scheduler] Closed missed appraisal for ${profile.basicInfo?.empId || profile._id}, next: ${nextAppraisalDate?.toISOString()?.split('T')[0]}`);
      
      // Notify the employee
      if (profile.userId?._id) {
        try {
          await createNotification({
            recipient: profile.userId._id,
            type: 'warning',
            title: '❌ Appraisal Closed',
            message: `Your appraisal form was closed as the deadline passed. Next appraisal scheduled for ${nextAppraisalDate?.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) || 'next year'}.`,
            link: '/employee-profile'
          });
        } catch (notifyErr) {
          console.error('[Scheduler] Failed to notify about closure:', notifyErr);
        }
      }
      
      // Notify HR about missed appraisals
      const hrUsers = await User.find({ role: 'HR', isActive: true });
      for (const hr of hrUsers) {
        try {
          await createNotification({
            recipient: hr._id,
            type: 'warning',
            title: '❌ Employee Missed Appraisal',
            message: `${profile.basicInfo?.name || 'Employee'} (${profile.basicInfo?.empId || 'N/A'}) missed their appraisal deadline.`,
            link: '/employees'
          });
        } catch (notifyErr) {
          console.error('[Scheduler] Failed to notify HR:', notifyErr);
        }
      }
    }
    
    console.log(`[Scheduler] Auto-close complete. Closed ${profiles.length} missed appraisals.`);
  } catch (error) {
    console.error('[Scheduler] Auto-close error:', error);
  }
};

// Send reminder to employees (1 day before expected date)
const sendEmployeeReminders = async () => {
  console.log('[Scheduler] Running employee reminder job...');
  
  try {
    const tomorrow = getStartOfDay();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfterTomorrow = getStartOfDay();
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
    
    const profiles = await EmployeeProfile.find({
      'professionalInfo.expectedAppraisalDate': {
        $gte: tomorrow,
        $lt: dayAfterTomorrow
      },
      'appraisalStatus.status': { $in: ['pending', null, undefined] }
    }).populate('userId');
    
    console.log(`[Scheduler] Found ${profiles.length} employees to remind`);
    
    for (const profile of profiles) {
      if (profile.userId?._id) {
        try {
          await createNotification({
            recipient: profile.userId._id,
            type: 'info',
            title: '📅 Appraisal Starting Tomorrow',
            message: 'Your appraisal form will be available tomorrow. Please prepare your self-assessment.',
            link: '/employee-profile'
          });
          console.log(`[Scheduler] Sent reminder to ${profile.basicInfo?.empId || profile._id}`);
        } catch (notifyErr) {
          console.error('[Scheduler] Failed to send reminder:', notifyErr);
        }
      }
    }
    
    console.log('[Scheduler] Employee reminders complete.');
  } catch (error) {
    console.error('[Scheduler] Employee reminder error:', error);
  }
};

// Notify HODs about employees with active appraisals
const notifyHODs = async () => {
  console.log('[Scheduler] Running HOD notification job...');
  
  try {
    const today = getStartOfDay();
    const tomorrow = getStartOfDay();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const profiles = await EmployeeProfile.find({
      'professionalInfo.expectedAppraisalDate': {
        $gte: today,
        $lt: tomorrow
      }
    }).populate({
      path: 'userId',
      populate: { path: 'branch' }
    });
    
    if (profiles.length === 0) {
      console.log('[Scheduler] No appraisals starting today');
      return;
    }
    
    const branchEmployees = {};
    for (const profile of profiles) {
      const branchId = profile.userId?.branch?._id?.toString();
      if (branchId) {
        if (!branchEmployees[branchId]) {
          branchEmployees[branchId] = {
            branchName: profile.userId.branch.name,
            employees: []
          };
        }
        branchEmployees[branchId].employees.push({
          empId: profile.basicInfo?.empId || '',
          name: profile.basicInfo?.name || profile.userId?.username || 'Unknown'
        });
      }
    }
    
    for (const [branchId, data] of Object.entries(branchEmployees)) {
      const hod = await User.findOne({
        role: 'HOD',
        branch: branchId,
        isActive: true
      });
      
      if (hod) {
        const employeeList = data.employees.map(e => `${e.name} (${e.empId})`).join(', ');
        try {
          await createNotification({
            recipient: hod._id,
            type: 'appraisal',
            title: '📊 Appraisals Started',
            message: `Appraisal period has started for: ${employeeList}`,
            link: '/appraisals'
          });
          console.log(`[Scheduler] Notified HOD of ${data.branchName}`);
        } catch (notifyErr) {
          console.error('[Scheduler] Failed to notify HOD:', notifyErr);
        }
      }
    }
    
    console.log('[Scheduler] HOD notifications complete.');
  } catch (error) {
    console.error('[Scheduler] HOD notification error:', error);
  }
};

// Start all scheduled jobs
const startScheduler = () => {
  console.log('[Scheduler] Starting appraisal scheduler...');
  
  // Run daily at 6:00 AM IST
  cron.schedule('30 0 * * *', async () => {
    console.log('[Scheduler] Running daily appraisal jobs at', new Date().toISOString());
    
    // Run all jobs in sequence
    await sendEmployeeReminders();
    await autoUnlockAppraisals();
    await notifyHODs();
    await sendDeadlineWarnings();
    await autoCloseMissedAppraisals();
  }, {
    timezone: 'Asia/Kolkata'
  });
  
  console.log('[Scheduler] Scheduler started. Jobs run daily at 6:00 AM IST.');
};

// Manual trigger for testing
const runNow = async () => {
  console.log('[Scheduler] Manual trigger - running all jobs now...');
  await sendEmployeeReminders();
  await autoUnlockAppraisals();
  await notifyHODs();
  await sendDeadlineWarnings();
  await autoCloseMissedAppraisals();
  console.log('[Scheduler] Manual trigger complete.');
};

export { 
  startScheduler, 
  runNow, 
  autoUnlockAppraisals, 
  sendEmployeeReminders, 
  notifyHODs,
  sendDeadlineWarnings,
  autoCloseMissedAppraisals
};
