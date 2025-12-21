import Branch from '../models/Branch.js';
import Institute from '../models/Institute.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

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
    // Check if institutes already exist - if so, skip seeding
    const existingInstituteCount = await Institute.countDocuments();
    if (existingInstituteCount > 0) {
      console.log(`Seed skipped: ${existingInstituteCount} institutes already exist in database.`);
      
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
