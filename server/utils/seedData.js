import Branch from '../models/Branch.js';
import Institute from '../models/Institute.js';
import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import HRProfile from '../models/HRProfile.js';
import bcrypt from 'bcryptjs';

// Migration function to fix old profile data (uses direct MongoDB operations to bypass validation)
const migrateProfileData = async () => {
  try {
    const collection = EmployeeProfile.collection;
    
    // Fix nptelCourses that are strings (convert to array of objects)
    const nptelResult = await collection.updateMany(
      { 'certifications.nptelCourses': { $type: 'string' } },
      [
        {
          $set: {
            'certifications.nptelCourses': {
              $cond: {
                if: { $eq: ['$certifications.nptelCourses', ''] },
                then: [],
                else: [{ name: '$certifications.nptelCourses', certificate: '' }]
              }
            }
          }
        }
      ]
    );
    
    // Fix additionalCourses that are strings (convert to array of objects)
    const additionalResult = await collection.updateMany(
      { 'certifications.additionalCourses': { $type: 'string' } },
      [
        {
          $set: {
            'certifications.additionalCourses': {
              $cond: {
                if: { $eq: ['$certifications.additionalCourses', ''] },
                then: [],
                else: [{ name: '$certifications.additionalCourses', certificate: '' }]
              }
            }
          }
        }
      ]
    );
    
    // Fix educationUG that is an object (convert to array)
    const ugResult = await collection.updateMany(
      { educationUG: { $type: 'object', $not: { $type: 'array' } } },
      [
        {
          $set: {
            educationUG: {
              $cond: {
                if: { $eq: [{ $type: '$educationUG' }, 'object'] },
                then: ['$educationUG'],
                else: []
              }
            }
          }
        }
      ]
    );
    
    // Fix educationPG that is an object (convert to array)
    const pgResult = await collection.updateMany(
      { educationPG: { $type: 'object', $not: { $type: 'array' } } },
      [
        {
          $set: {
            educationPG: {
              $cond: {
                if: { $eq: [{ $type: '$educationPG' }, 'object'] },
                then: ['$educationPG'],
                else: []
              }
            }
          }
        }
      ]
    );
    
    // Fix educationPhD that is an object (convert to array)
    const phdResult = await collection.updateMany(
      { educationPhD: { $type: 'object', $not: { $type: 'array' } } },
      [
        {
          $set: {
            educationPhD: {
              $cond: {
                if: { $eq: [{ $type: '$educationPhD' }, 'object'] },
                then: ['$educationPhD'],
                else: []
              }
            }
          }
        }
      ]
    );
    
    const totalMigrated = nptelResult.modifiedCount + additionalResult.modifiedCount + 
                          ugResult.modifiedCount + pgResult.modifiedCount + phdResult.modifiedCount;
    
    if (totalMigrated > 0) {
      console.log(`Migrated ${totalMigrated} profile fields to new schema format.`);
    }
  } catch (error) {
    console.error('Profile migration error:', error.message);
  }
};

// Ensure HR user has an HRProfile with empId EMP011
const ensureHRProfile = async () => {
  try {
    // Find HR user(s)
    const hrUsers = await User.find({ role: 'HR' });
    
    for (const hrUser of hrUsers) {
      // Check if HR already has an HRProfile
      let profile = await HRProfile.findOne({ userId: hrUser._id });
      
      if (profile) {
        // If profile exists but no employeeId, set to EMP011
        if (!profile.professionalInfo?.employeeId) {
          profile.professionalInfo = profile.professionalInfo || {};
          profile.professionalInfo.employeeId = 'EMP011';
          await profile.save();
          console.log(`Updated HR user ${hrUser.username} with empId: EMP011`);
        }
      } else {
        // Create new HRProfile with empId EMP011
        await HRProfile.create({
          userId: hrUser._id,
          professionalInfo: {
            employeeId: 'EMP011',
            department: 'Human Resources',
            designation: 'HR Admin'
          }
        });
        console.log(`Created HR profile for ${hrUser.username} with empId: EMP011`);
      }
    }
  } catch (error) {
    console.error('Error ensuring HR profile:', error.message);
  }
};

// Helper function to seed demo users when institutes already exist
const seedDemoUsers = async () => {
  try {
    const institutes = await Institute.find();
    const branches = await Branch.find();
    
    if (institutes.length === 0 || branches.length === 0) {
      console.log('Cannot seed demo users: No institutes or branches found');
      return;
    }

    const demoUsers = [
      { username: 'hr_admin', password: 'hr123456', role: 'HR' },
      { username: 'hod_cse', password: 'hod123456', role: 'HOD', branch: branches[0]._id, institute: institutes[0]._id },
      { username: 'employee_it', password: 'emp123456', role: 'Employee', branch: branches[1]._id, institute: institutes[0]._id },
      { username: 'rd_user', password: 'rd123456', role: 'R&D' },
      { username: 'director_gnitc', password: 'dir123456', role: 'Director', institute: institutes[0]._id }
    ];

    for (const userData of demoUsers) {
      const user = new User(userData);
      await user.save();
    }
    console.log('Demo users seeded successfully');
  } catch (error) {
    console.error('Error seeding demo users:', error);
  }
};

const seedData = async () => {
  try {
    // Migrate any existing profiles to new schema format
    await migrateProfileData();
    
    // Ensure HR user has an EmployeeProfile with empId EMP011
    await ensureHRProfile();
    
    // Check if institutes already exist - if so, ensure they have the type field
    const existingInstituteCount = await Institute.countDocuments();
    if (existingInstituteCount > 0) {
      console.log(`${existingInstituteCount} institutes already exist in database.`);
      
      // Check if any institutes are missing the 'type' field and update them
      const institutesWithoutType = await Institute.countDocuments({ type: { $exists: false } });
      if (institutesWithoutType > 0) {
        console.log(`Updating ${institutesWithoutType} institutes with missing 'type' field...`);
        // Update all institutes to have type 'GNI' (since we only have GNI institutes)
        await Institute.updateMany(
          { type: { $exists: false } },
          { $set: { type: 'GNI' } }
        );
        console.log('Institutes updated with type field!');
      }
      
      // Fix branch-institute relationships if branches have invalid institute references
      const allInstitutes = await Institute.find();
      const allBranches = await Branch.find();
      
      // Map branch codes to their institute codes
      const branchToInstitute = {
        // GNITC branches
        'CSE': 'GNITC', 'CSE(CS)': 'GNITC', 'CSE(AIML)': 'GNITC', 'CSE(IOT)': 'GNITC', 
        'CSE(DS)': 'GNITC', 'AI&DS': 'GNITC', 'IT': 'GNITC', 'ECE': 'GNITC', 
        'EEE': 'GNITC', 'ME': 'GNITC', 'CE': 'GNITC', 'H&S': 'GNITC',
        // GNIT branches
        'CSE(AI&ML)': 'GNIT', 'MBA': 'GNIT',
        // GNHMC branches
        'HOM-PHARM': 'GNHMC', 'MAT-MED': 'GNHMC', 'ORG-PHIL': 'GNHMC', 
        'ANATOMY': 'GNHMC', 'PHYS-BIO': 'GNHMC', 'YOGA': 'GNHMC',
        // GNIPS branches
        'B-PHARM': 'GNIPS', 'M-PHARM': 'GNIPS', 'PHARM-ANAL': 'GNIPS', 
        'PHARMACEUTICS': 'GNIPS', 'PHARMACOLOGY': 'GNIPS',
        // PIDSRC branches
        'ORAL-MED': 'PIDSRC', 'ORAL-SURG': 'PIDSRC', 'CONS-DENT': 'PIDSRC', 
        'ORTHO': 'PIDSRC', 'PROSTHO': 'PIDSRC', 'PERIO': 'PIDSRC', 
        'PEDO': 'PIDSRC', 'ORAL-PATH': 'PIDSRC',
        // GNIET branches
        'EE': 'GNIET'
      };
      
      let branchUpdates = 0;
      for (const branch of allBranches) {
        // Check if branch's institute reference is valid
        const instituteExists = allInstitutes.find(i => i._id.toString() === branch.institute?.toString());
        if (!instituteExists) {
          // Find correct institute based on branch code
          let targetInstituteCode = branchToInstitute[branch.code];
          
          // For common codes like CSE, ME, CE etc. that exist in multiple institutes, default to GNITC
          if (!targetInstituteCode && ['CSE', 'ME', 'CE', 'ECE', 'EEE', 'IT', 'H&S'].includes(branch.code)) {
            targetInstituteCode = 'GNITC';
          }
          
          if (targetInstituteCode) {
            const targetInstitute = allInstitutes.find(i => i.code === targetInstituteCode);
            if (targetInstitute) {
              await Branch.updateOne(
                { _id: branch._id },
                { $set: { institute: targetInstitute._id } }
              );
              branchUpdates++;
            }
          }
        }
      }
      
      if (branchUpdates > 0) {
        console.log(`Fixed ${branchUpdates} branch-institute references!`);
      }
      
      // Remove duplicate branches (keep only one per code+institute combination)
      console.log('Checking for duplicate branches...');
      const duplicateCheck = await Branch.aggregate([
        { $group: { _id: { code: "$code", institute: "$institute" }, count: { $sum: 1 }, ids: { $push: "$_id" } } },
        { $match: { count: { $gt: 1 } } }
      ]);
      
      if (duplicateCheck.length > 0) {
        let removedCount = 0;
        for (const dup of duplicateCheck) {
          // Keep the first one, remove the rest
          const idsToRemove = dup.ids.slice(1);
          await Branch.deleteMany({ _id: { $in: idsToRemove } });
          removedCount += idsToRemove.length;
        }
        console.log(`Removed ${removedCount} duplicate branches!`);
      }
      
      // Ensure CSE(ET) branch exists for GNITC
      const gnitcInst = allInstitutes.find(i => i.code === 'GNITC');
      if (gnitcInst) {
        const cseETExists = await Branch.findOne({ code: 'CSE(ET)', institute: gnitcInst._id });
        if (!cseETExists) {
          await Branch.create({
            name: 'Computer Science and Engineering (ET)',
            code: 'CSE(ET)',
            institute: gnitcInst._id
          });
          console.log('Added CSE(ET) branch to GNITC!');
        }
      }
      
      // Ensure GNIT has all its branches including CSE(ET)
      const gnitInst = allInstitutes.find(i => i.code === 'GNIT');
      if (gnitInst) {
        const gnitBranchDefs = [
          { name: 'Computer Science and Engineering', code: 'CSE' },
          { name: 'Computer Science and Engineering (Artificial Intelligence & Machine Learning)', code: 'CSE(AI&ML)' },
          { name: 'Computer Science and Engineering (Cyber Security)', code: 'CSE(CS)' },
          { name: 'Computer Science and Engineering (ET)', code: 'CSE(ET)' },
          { name: 'Artificial Intelligence and Data Science', code: 'AI&DS' },
          { name: 'Information Technology', code: 'IT' },
          { name: 'Electronics and Communication Engineering', code: 'ECE' },
          { name: 'Electrical and Electronics Engineering', code: 'EEE' },
          { name: 'Mechanical Engineering', code: 'ME' },
          { name: 'Civil Engineering', code: 'CE' },
          { name: 'Master of Business Administration', code: 'MBA' },
          { name: 'Humanities and Sciences', code: 'H&S' }
        ];
        
        let addedCount = 0;
        for (const branchDef of gnitBranchDefs) {
          const exists = await Branch.findOne({ code: branchDef.code, institute: gnitInst._id });
          if (!exists) {
            await Branch.create({ ...branchDef, institute: gnitInst._id });
            addedCount++;
          }
        }
        if (addedCount > 0) {
          console.log(`Added ${addedCount} missing branches to GNIT!`);
        }
      }
      
      // Still check for demo users
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('No users found, seeding demo users...');
        await seedDemoUsers();
      }
      return;
    }

    console.log('No institutes found. Seeding initial data...');
    
    // Drop the unique indexes if they exist (allows same branch names/codes across institutes)
    try {
      await Branch.collection.dropIndex('name_1');
      console.log('Dropped name_1 index from branches');
    } catch (e) {
      // Index doesn't exist, that's fine
    }
    try {
      await Branch.collection.dropIndex('code_1');
      console.log('Dropped code_1 index from branches');
    } catch (e) {
      // Index doesn't exist, that's fine
    }

    // Seed Institutes first - GNI Institutes (all 6)
    const institutes = [
      { name: 'Guru Nanak Institutions Technical Campus (Autonomous)', code: 'GNITC', type: 'GNI' },
      { name: 'Guru Nanak Institute of Technology (Autonomous)', code: 'GNIT', type: 'GNI' },
      { name: 'Guru Nanak Homoeopathic Medical College and Hospital', code: 'GNHMC', type: 'GNI' },
      { name: 'Guru Nanak Institute of Pharmaceutical Sciences', code: 'GNIPS', type: 'GNI' },
      { name: 'Panineeya Institute of Dental Sciences & Research Centre', code: 'PIDSRC', type: 'GNI' },
      { name: 'Guru Nanak Institute of Engineering and Technology (Nagpur)', code: 'GNIET', type: 'GNI' }
    ];
    const createdInstitutes = await Institute.insertMany(institutes);
    console.log('Institutes seeded successfully (6 institutes)');

    // Get GNITC institute ID for linking branches
    const gnitcInstitute = createdInstitutes.find(i => i.code === 'GNITC');
    
    // Seed Branches - GNITC Departments (linked to GNITC)
    const gnitcBranches = [
      { name: 'Computer Science and Engineering', code: 'CSE', institute: gnitcInstitute._id },
      { name: 'Computer Science and Engineering (Cyber Security)', code: 'CSE(CS)', institute: gnitcInstitute._id },
      { name: 'Computer Science and Engineering (Artificial Intelligence & Machine Learning)', code: 'CSE(AIML)', institute: gnitcInstitute._id },
      { name: 'Computer Science and Engineering (Internet of Things)', code: 'CSE(IOT)', institute: gnitcInstitute._id },
      { name: 'Computer Science and Engineering (Data Science)', code: 'CSE(DS)', institute: gnitcInstitute._id },
      { name: 'Artificial Intelligence and Data Science', code: 'AI&DS', institute: gnitcInstitute._id },
      { name: 'Information Technology', code: 'IT', institute: gnitcInstitute._id },
      { name: 'Electronics and Communication Engineering', code: 'ECE', institute: gnitcInstitute._id },
      { name: 'Electrical and Electronics Engineering', code: 'EEE', institute: gnitcInstitute._id },
      { name: 'Mechanical Engineering', code: 'ME', institute: gnitcInstitute._id },
      { name: 'Civil Engineering', code: 'CE', institute: gnitcInstitute._id },
      { name: 'Humanities and Sciences', code: 'H&S', institute: gnitcInstitute._id }
    ];
    const createdGnitcBranches = await Branch.insertMany(gnitcBranches);
    console.log('GNITC branches seeded successfully');

    // Get GNIT institute ID for linking branches
    const gnitInstitute = createdInstitutes.find(i => i.code === 'GNIT');
    
    // Seed Branches - GNIT Departments (linked to GNIT)
    const gnitBranches = [
      { name: 'Computer Science and Engineering', code: 'CSE', institute: gnitInstitute._id },
      { name: 'Computer Science and Engineering (Artificial Intelligence & Machine Learning)', code: 'CSE(AI&ML)', institute: gnitInstitute._id },
      { name: 'Computer Science and Engineering (Cyber Security)', code: 'CSE(CS)', institute: gnitInstitute._id },
      { name: 'Artificial Intelligence and Data Science', code: 'AI&DS', institute: gnitInstitute._id },
      { name: 'Civil Engineering', code: 'CE', institute: gnitInstitute._id },
      { name: 'Mechanical Engineering', code: 'ME', institute: gnitInstitute._id },
      { name: 'Electronics and Communication Engineering', code: 'ECE', institute: gnitInstitute._id },
      { name: 'Electrical and Electronics Engineering', code: 'EEE', institute: gnitInstitute._id },
      { name: 'Information Technology', code: 'IT', institute: gnitInstitute._id },
      { name: 'Humanities and Sciences', code: 'H&S', institute: gnitInstitute._id },
      { name: 'Master of Business Administration', code: 'MBA', institute: gnitInstitute._id }
    ];
    const createdGnitBranches = await Branch.insertMany(gnitBranches);
    console.log('GNIT branches seeded successfully');

    // Get GNHMC institute ID for linking branches
    const gnhmcInstitute = createdInstitutes.find(i => i.code === 'GNHMC');
    
    // Seed Branches - GNHMC Departments (linked to GNHMC)
    const gnhmcBranches = [
      { name: 'Department of Homoeopathic Pharmacy', code: 'HOM-PHARM', institute: gnhmcInstitute._id },
      { name: 'Department of Materia Medica', code: 'MAT-MED', institute: gnhmcInstitute._id },
      { name: 'Department of Organon & Philosophy', code: 'ORG-PHIL', institute: gnhmcInstitute._id },
      { name: 'Department of Anatomy', code: 'ANATOMY', institute: gnhmcInstitute._id },
      { name: 'Department of Physiology & Biochemistry', code: 'PHYS-BIO', institute: gnhmcInstitute._id },
      { name: 'Department of Yoga', code: 'YOGA', institute: gnhmcInstitute._id }
    ];
    const createdGnhmcBranches = await Branch.insertMany(gnhmcBranches);
    console.log('GNHMC branches seeded successfully');

    // Get GNIPS institute ID for linking branches
    const gnipsInstitute = createdInstitutes.find(i => i.code === 'GNIPS');
    
    // Seed Branches - GNIPS Courses (linked to GNIPS)
    const gnipsBranches = [
      { name: 'Bachelor of Pharmacy (B.Pharmacy)', code: 'B-PHARM', institute: gnipsInstitute._id },
      { name: 'Master of Pharmacy (M.Pharmacy)', code: 'M-PHARM', institute: gnipsInstitute._id },
      { name: 'Pharmaceutical Analysis', code: 'PHARM-ANAL', institute: gnipsInstitute._id },
      { name: 'Pharmaceutics', code: 'PHARMACEUTICS', institute: gnipsInstitute._id },
      { name: 'Pharmacology', code: 'PHARMACOLOGY', institute: gnipsInstitute._id }
    ];
    const createdGnipsBranches = await Branch.insertMany(gnipsBranches);
    console.log('GNIPS branches seeded successfully');

    // Get PIDSRC institute ID for linking branches
    const pidsrcInstitute = createdInstitutes.find(i => i.code === 'PIDSRC');
    
    // Seed Branches - PIDSRC Departments (linked to PIDSRC)
    const pidsrcBranches = [
      { name: 'Oral Medicine & Radiology', code: 'ORAL-MED', institute: pidsrcInstitute._id },
      { name: 'Oral & Maxillofacial Surgery', code: 'ORAL-SURG', institute: pidsrcInstitute._id },
      { name: 'Conservative Dentistry & Endodontics', code: 'CONS-DENT', institute: pidsrcInstitute._id },
      { name: 'Orthodontics & Dentofacial Orthopedics', code: 'ORTHO', institute: pidsrcInstitute._id },
      { name: 'Prosthodontics', code: 'PROSTHO', institute: pidsrcInstitute._id },
      { name: 'Periodontology', code: 'PERIO', institute: pidsrcInstitute._id },
      { name: 'Pedodontics', code: 'PEDO', institute: pidsrcInstitute._id },
      { name: 'Oral Pathology', code: 'ORAL-PATH', institute: pidsrcInstitute._id }
    ];
    const createdPidsrcBranches = await Branch.insertMany(pidsrcBranches);
    console.log('PIDSRC branches seeded successfully');

    // Get GNIET institute ID for linking branches
    const gnietInstitute = createdInstitutes.find(i => i.code === 'GNIET');
    
    // Seed Branches - GNIET Departments (linked to GNIET - Nagpur)
    const gnietBranches = [
      { name: 'Computer Science & Engineering', code: 'CSE', institute: gnietInstitute._id },
      { name: 'Electronics & Communication Engineering', code: 'ECE', institute: gnietInstitute._id },
      { name: 'Electrical Engineering', code: 'EE', institute: gnietInstitute._id },
      { name: 'Mechanical Engineering', code: 'ME', institute: gnietInstitute._id },
      { name: 'Civil Engineering', code: 'CE', institute: gnietInstitute._id }
    ];
    const createdGnietBranches = await Branch.insertMany(gnietBranches);
    console.log('GNIET branches seeded successfully');

    // Combine all branches for demo users
    const createdBranches = [...createdGnitcBranches, ...createdGnitBranches, ...createdGnhmcBranches, ...createdGnipsBranches, ...createdPidsrcBranches, ...createdGnietBranches];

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
