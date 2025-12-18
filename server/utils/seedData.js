import Branch from '../models/Branch.js';
import Institute from '../models/Institute.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

const seedData = async () => {
  try {
    // Clear existing institutes and reseed with updated names
    console.log('Clearing existing institutes...');
    await Institute.deleteMany({});
    
    // Check if branches exist
    const branchCount = await Branch.countDocuments();
    let createdBranches;
    
    if (branchCount === 0) {
      // Seed Branches
      const branches = [
        { name: 'Computer Science and Engineering', code: 'CSE' },
        { name: 'Information Technology', code: 'IT' }
      ];
      createdBranches = await Branch.insertMany(branches);
      console.log('Branches seeded successfully');
    } else {
      createdBranches = await Branch.find();
      console.log('Branches already exist, skipping...');
    }

    // Seed Institutes with updated names
    const institutes = [
      { name: 'Guru Nanak Institutions Technical Campus (Autonomous)', code: 'GNITC' },
      { name: 'Guru Nanak Institute of Technology (Autonomous)', code: 'GNIT' },
      { name: 'Guru Nanak Homoeopathic Medical College and Hospital', code: 'GNHMC' },
      { name: 'Guru Nanak Institute of Pharmaceutical Sciences', code: 'GNIPS' },
      { name: 'Panineeya Institute Of Dental Sciences & Research Centre', code: 'PIDSRC' },
      { name: 'Guru Nanak Institute of Engineering and Technology (Nagpur)', code: 'GNIET' }
    ];

    const createdInstitutes = await Institute.insertMany(institutes);
    console.log('Institutes seeded successfully with updated names');

    // Seed demo users for each role
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const demoUsers = [
        {
          username: 'hr_admin',
          password: 'hr123456',
          role: 'HR'
        },
        {
          username: 'hod_cse',
          password: 'hod123456',
          role: 'HOD',
          branch: createdBranches[0]._id,
          institute: createdInstitutes[0]._id
        },
        {
          username: 'employee_it',
          password: 'emp123456',
          role: 'Employee',
          branch: createdBranches[1]._id,
          institute: createdInstitutes[0]._id
        },
        {
          username: 'rd_user',
          password: 'rd123456',
          role: 'R&D'
        },
        {
          username: 'director_gnitc',
          password: 'dir123456',
          role: 'Director',
          institute: createdInstitutes[0]._id
        }
      ];

      for (const userData of demoUsers) {
        const user = new User(userData);
        await user.save();
      }
      console.log('Demo users seeded successfully');
    }

    console.log('Seed completed!');
  } catch (error) {
    console.error('Seed error:', error);
  }
};

export default seedData;
