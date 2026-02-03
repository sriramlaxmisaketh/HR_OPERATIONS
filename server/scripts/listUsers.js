import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import path from 'path';
import { fileURLToPath } from 'url';

// Load env vars
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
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

const listUsers = async () => {
  await connectDB();
  
  try {
    const users = await User.find({});
    console.log('--- Users List ---');
    users.forEach(user => {
      console.log(`ID: ${user._id}, Username: "${user.username}", Role: "${user.role}"`);
    });
    console.log('------------------');
    console.log(`Total users: ${users.length}`);
  } catch (error) {
    console.error('Error listing users:', error);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

listUsers();
