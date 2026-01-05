import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';

dotenv.config();

// Test accounts to delete (based on Employee IDs from the screenshot)
const testEmployeeIds = [
  'EDIT_TEST_1767448557',
  'EDIT_TEST_1767448456',
  'TEST_EMP_1767448363',
  'TEST_EMP_001'
];

const deleteTestAccounts = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB successfully.\n');

    console.log('Looking for test accounts to delete:');
    testEmployeeIds.forEach(id => console.log(`  - ${id}`));
    console.log('');

    // Find employee profiles with these Employee IDs
    const profilesToDelete = await EmployeeProfile.find({
      'basicInfo.empId': { $in: testEmployeeIds }
    }).select('userId basicInfo.empId');

    console.log(`Found ${profilesToDelete.length} employee profiles to delete.\n`);

    if (profilesToDelete.length === 0) {
      console.log('No matching profiles found. Exiting.');
      await mongoose.disconnect();
      return;
    }

    // Get the user IDs associated with these profiles
    const userIds = profilesToDelete.map(profile => profile.userId);
    
    // Log what we're about to delete
    console.log('Profiles to be deleted:');
    profilesToDelete.forEach(profile => {
      console.log(`  - Employee ID: ${profile.basicInfo.empId}, User ID: ${profile.userId}`);
    });
    console.log('');

    // Delete the employee profiles
    const profileDeleteResult = await EmployeeProfile.deleteMany({
      'basicInfo.empId': { $in: testEmployeeIds }
    });
    console.log(`✓ Deleted ${profileDeleteResult.deletedCount} employee profiles.`);

    // Delete the associated users
    const userDeleteResult = await User.deleteMany({
      _id: { $in: userIds }
    });
    console.log(`✓ Deleted ${userDeleteResult.deletedCount} user accounts.`);

    console.log('\n========================================');
    console.log('✓ All test accounts deleted successfully!');
    console.log('========================================\n');

    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
    
  } catch (error) {
    console.error('Error deleting test accounts:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

deleteTestAccounts();
