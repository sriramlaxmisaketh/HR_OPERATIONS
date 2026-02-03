import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Point explicitly to server/.env
dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const findSpecificUsers = async () => {
  await connectDB();
  
  try {
    const regexTargets = [/rinku sharma/i, /admin hr/i];
    
    // Find broadly
    const users = await User.find({
      username: { $in: regexTargets }
    });
    
    console.log('--- Target Users Found ---');
    users.forEach(user => {
      console.log(`ID: ${user._id}, Username: "${user.username}", Role: "${user.role}"`);
    });
    
    if (users.length === 0) {
        console.log("No exact matches found. Searching broadly...");
        const broadUsers = await User.find({
            username: { $regex: /rinku|admin/i }
        });
        broadUsers.forEach(user => {
             console.log(`ID: ${user._id}, Username: "${user.username}", Role: "${user.role}"`);
        });
    }

    console.log('------------------');
  } catch (error) {
    console.error('Error finding users:', error);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

findSpecificUsers();
