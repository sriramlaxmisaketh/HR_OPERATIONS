
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Institute from '../server/models/Institute.js';
import Branch from '../server/models/Branch.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env vars
dotenv.config({ path: join(__dirname, '../server/.env') });

const ALLOWED_CODES = ['GNITC', 'GNIT', 'GNHMMCH'];

const cleanup = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // 1. Find all institutes
    const allInstitutes = await Institute.find({});
    console.log(`Found ${allInstitutes.length} institutes.`);

    // 2. Identify institutes to remove
    const toRemove = allInstitutes.filter(inst => !ALLOWED_CODES.includes(inst.code));
    const toKeep = allInstitutes.filter(inst => ALLOWED_CODES.includes(inst.code));

    console.log(`Keeping: ${toKeep.map(i => i.code).join(', ')}`);
    
    if (toRemove.length === 0) {
      console.log('No institutes to remove.');
    } else {
      console.log(`Removing: ${toRemove.map(i => `${i.name} (${i.code})`).join(', ')}`);

      for (const inst of toRemove) {
        // Delete the institute
        await Institute.findByIdAndDelete(inst._id);
        
        // Delete associated branches
        const branchResult = await Branch.deleteMany({ institute: inst._id });
        console.log(`Deleted institute ${inst.code} and ${branchResult.deletedCount} branches.`);
      }
    }

    console.log('Cleanup complete.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

cleanup();
