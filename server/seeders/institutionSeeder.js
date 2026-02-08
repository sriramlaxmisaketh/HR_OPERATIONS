import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Institute from '../models/Institute.js';
import Branch from '../models/Branch.js';

dotenv.config();

// Institution Data from PDF
const institutionsData = [
  {
    name: 'Guru Nanak Institutions Technical Campus',
    code: 'GNITC',
    type: 'GNITC',
    categories: ['Teaching', 'Labs', 'Non-Teaching'],
    isActive: true,
    departments: {
      Teaching: [
        { name: 'Computer Science and Engineering', code: 'CSE' },
        { name: 'Information Technology', code: 'IT' },
        { name: 'Artificial Intelligence and Machine Learning', code: 'AIML' },
        { name: 'Artificial Intelligence and Data Science', code: 'AIDS' },
        { name: 'Internet of Things', code: 'IoT' },
        { name: 'Electronics and Communication Engineering', code: 'ECE' },
        { name: 'Electrical and Electronics Engineering', code: 'EEE' },
        { name: 'Civil Engineering', code: 'CIVIL' },
        { name: 'Mechanical Engineering', code: 'MECH' },
        { name: 'Humanities & Sciences - English', code: 'H&S-ENG' },
        { name: 'Humanities & Sciences - Mathematics', code: 'H&S-MATH' },
        { name: 'Humanities & Sciences - Physics', code: 'H&S-PHY' },
        { name: 'Humanities & Sciences - Chemistry', code: 'H&S-CHEM' },
        { name: 'Master of Business Administration', code: 'MBA' },
        { name: 'School of Business - CSE', code: 'SB-CSE' },
        { name: 'School of Business - ET', code: 'SB-ET' },
        { name: 'School of Business - ECE', code: 'SB-ECE' },
        { name: 'Bachelor of Pharmacy', code: 'B.PHARM' },
        { name: 'Master of Pharmacy', code: 'M.PHARM' },
        { name: 'Doctor of Pharmacy', code: 'PHARM.D' }
      ],
      'Non-Teaching': [
        { name: 'Human Resources', code: 'HR' },
        { name: 'IT Services', code: 'IT-SERVICES' },
        { name: 'Administration', code: 'ADMIN' },
        { name: 'Accounts', code: 'ACCOUNTS' },
        { name: 'Academics', code: 'ACADEMICS' },
        { name: 'Examinations', code: 'EXAMS' },
        { name: 'Admissions', code: 'ADMISSIONS' },
        { name: 'Placements', code: 'PLACEMENTS' },
        { name: 'Establishment', code: 'ESTABLISHMENT' },
        { name: 'Library', code: 'LIBRARY' },
        { name: 'Hostel', code: 'HOSTEL' },
        { name: 'Maintenance', code: 'MAINTENANCE' },
        { name: 'Security', code: 'SECURITY' },
        { name: 'Transport', code: 'TRANSPORT' },
        { name: 'Sports', code: 'SPORTS' },
        { name: 'Infrastructure', code: 'INFRASTRUCTURE' }
      ]
    }
  },
  {
    name: 'Guru Nanak Institute of Technology',
    code: 'GNIT',
    type: 'GNIT',
    categories: ['Teaching', 'Labs', 'Non-Teaching'],
    isActive: true,
    departments: {
      Teaching: [
        { name: 'Computer Science and Engineering', code: 'CSE' },
        { name: 'Information Technology', code: 'IT' },
        { name: 'Artificial Intelligence and Machine Learning', code: 'AIML' },
        { name: 'Artificial Intelligence and Data Science', code: 'AIDS' },
        { name: 'Computer Science', code: 'CS' },
        { name: 'Electronics and Communication Engineering', code: 'ECE' },
        { name: 'Electrical and Electronics Engineering', code: 'EEE' },
        { name: 'Civil Engineering', code: 'CIVIL' },
        { name: 'Mechanical Engineering', code: 'MECH' },
        { name: 'Humanities & Sciences - English', code: 'H&S-ENG' },
        { name: 'Humanities & Sciences - Mathematics', code: 'H&S-MATH' },
        { name: 'Humanities & Sciences - Physics', code: 'H&S-PHY' },
        { name: 'Humanities & Sciences - Chemistry', code: 'H&S-CHEM' },
        { name: 'Master of Business Administration', code: 'MBA' }
      ],
      'Non-Teaching': [
        { name: 'Human Resources', code: 'HR' },
        { name: 'IT Services', code: 'IT-SERVICES' },
        { name: 'Administration', code: 'ADMIN' },
        { name: 'Accounts', code: 'ACCOUNTS' },
        { name: 'Academics', code: 'ACADEMICS' },
        { name: 'Examinations', code: 'EXAMS' },
        { name: 'Admissions', code: 'ADMISSIONS' },
        { name: 'Placements', code: 'PLACEMENTS' },
        { name: 'Establishment', code: 'ESTABLISHMENT' },
        { name: 'Library', code: 'LIBRARY' },
        { name: 'Hostel', code: 'HOSTEL' },
        { name: 'Maintenance', code: 'MAINTENANCE' },
        { name: 'Security', code: 'SECURITY' },
        { name: 'Transport', code: 'TRANSPORT' },
        { name: 'Sports', code: 'SPORTS' }
      ]
    }
  },
  {
    name: 'Guru Nanak Homoeopathic Medical College & Hospital',
    code: 'GNHMMCH',
    type: 'GNHMMCH',
    categories: ['Teaching', 'Labs', 'Non-Teaching', 'Hospital'],
    isActive: true,
    departments: {
      Teaching: [
        { name: 'Organon of Medicine', code: 'ORGANON' },
        { name: 'Materia Medica', code: 'MAT-MED' },
        { name: 'Repertory', code: 'REPERTORY' },
        { name: 'Homoeopathic Pharmacy', code: 'HOMEO-PHARM' },
        { name: 'Human Anatomy', code: 'ANATOMY' },
        { name: 'Physiology & Biochemistry', code: 'PHYSIO-BIO' },
        { name: 'Practice of Medicine', code: 'PRACTICE-MED' },
        { name: 'Pathology', code: 'PATHOLOGY' },
        { name: 'Surgery', code: 'SURGERY' },
        { name: 'Forensic Medicine and Toxicology', code: 'FORENSIC' },
        { name: 'Obstetrics and Gynecology', code: 'OB-GYN' },
        { name: 'Community Medicine', code: 'COMMUNITY-MED' },
        { name: 'Homoeopathy', code: 'HOMOEOPATHY' }
      ],
      'Non-Teaching': [
        { name: 'Administration', code: 'ADMIN' },
        { name: 'Accounts', code: 'ACCOUNTS' },
        { name: 'Establishment', code: 'ESTABLISHMENT' },
        { name: 'Library', code: 'LIBRARY' },
        { name: 'Maintenance', code: 'MAINTENANCE' }
      ]
    }
  }
];

const seedInstitutions = async () => {
  try {
    console.log('🌱 Starting institution seeding...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('📦 Connected to MongoDB');

    // Clear existing data (optional - comment out if you want to keep existing)
    // await Institute.deleteMany({});
    // await Branch.deleteMany({});
    // console.log('🗑️ Cleared existing institutions and branches');

    for (const instData of institutionsData) {
      // Check if institute already exists
      let institute = await Institute.findOne({ code: instData.code });
      
      if (!institute) {
        // Create institute
        institute = await Institute.create({
          name: instData.name,
          code: instData.code,
          type: instData.type,
          category: instData.categories[0], // Primary category
          isActive: instData.isActive
        });
        console.log(`✅ Created institute: ${instData.name}`);
      } else {
        console.log(`⏭️ Institute already exists: ${instData.name}`);
      }

      // Create branches/departments for each category
      for (const [category, departments] of Object.entries(instData.departments)) {
        for (const dept of departments) {
          const existingBranch = await Branch.findOne({ 
            code: dept.code, 
            institute: institute._id 
          });

          if (!existingBranch) {
            await Branch.create({
              name: dept.name,
              code: dept.code,
              institute: institute._id,
              category: category,
              isActive: true
            });
            console.log(`  📚 Created department: ${dept.name} (${category})`);
          }
        }
      }
    }

    console.log('\n🎉 Seeding completed successfully!');
    
    // Summary
    const totalInstitutes = await Institute.countDocuments();
    const totalBranches = await Branch.countDocuments();
    console.log(`📊 Summary: ${totalInstitutes} institutes, ${totalBranches} departments`);

  } catch (error) {
    console.error('❌ Seeding error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
};

// Run seeder
seedInstitutions();

export { institutionsData, seedInstitutions };
