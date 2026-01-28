import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Hierarchy from '../models/Hierarchy.js';
import HierarchyRole from '../models/HierarchyRole.js';

// Get directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

// Clone specific appraisal hierarchy to reporting (deleting existing reporting first)
const cloneAppraisalToReporting = async () => {
  try {
    await connectDB();

    const APPRAISAL_HIERARCHY_NAME = 'Test 12026';

    // Find the appraisal hierarchy with the specific name
    const appraisalHierarchy = await Hierarchy.findOne({ 
      purpose: 'appraisal', 
      name: APPRAISAL_HIERARCHY_NAME 
    });

    if (!appraisalHierarchy) {
      console.log(`No appraisal hierarchy found with name: "${APPRAISAL_HIERARCHY_NAME}"`);
      
      // List available appraisal hierarchies
      const available = await Hierarchy.find({ purpose: 'appraisal' });
      console.log('\nAvailable appraisal hierarchies:');
      available.forEach(h => console.log(`  - "${h.name}" (v${h.version})`));
      
      process.exit(0);
    }

    console.log(`Found appraisal hierarchy: "${appraisalHierarchy.name}" (v${appraisalHierarchy.version})`);

    // Delete ALL existing reporting hierarchies and their roles
    console.log('\n--- Deleting existing reporting hierarchies ---');
    const existingReportingHierarchies = await Hierarchy.find({ purpose: 'reporting' });
    
    for (const h of existingReportingHierarchies) {
      // Delete all roles for this hierarchy
      const deletedRoles = await HierarchyRole.deleteMany({ hierarchyId: h._id });
      console.log(`  Deleted ${deletedRoles.deletedCount} roles from "${h.name}"`);
      
      // Delete the hierarchy
      await Hierarchy.deleteOne({ _id: h._id });
      console.log(`  Deleted hierarchy: "${h.name}"`);
    }
    
    if (existingReportingHierarchies.length === 0) {
      console.log('  No existing reporting hierarchies found.');
    }

    // Get all roles from the appraisal hierarchy
    const appraisalRoles = await HierarchyRole.find({ hierarchyId: appraisalHierarchy._id });
    console.log(`\nFound ${appraisalRoles.length} roles in appraisal hierarchy "${APPRAISAL_HIERARCHY_NAME}".`);

    // Create new reporting hierarchy with similar name
    const reportingHierarchy = new Hierarchy({
      name: 'Reporting Hierarchy 2026',
      purpose: 'reporting',
      version: 1,
      isActive: true,
      createdBy: appraisalHierarchy.createdBy,
      roleCount: appraisalRoles.length,
      description: `Reporting hierarchy cloned from "${APPRAISAL_HIERARCHY_NAME}"`
    });

    await reportingHierarchy.save();
    console.log(`\nCreated reporting hierarchy: "${reportingHierarchy.name}"`);

    // Map old role IDs to new role IDs
    const roleIdMap = new Map();

    // First pass: create all roles without reportsTo
    console.log('\n--- Creating roles ---');
    for (const role of appraisalRoles) {
      const newRole = new HierarchyRole({
        designationName: role.designationName,
        institute: role.institute,
        hierarchyId: reportingHierarchy._id,
        level: role.level,
        positionData: role.positionData,
        hasMultipleReporting: role.hasMultipleReporting,
        isTopLevel: role.isTopLevel,
        reportsTo: [] // Will be updated in second pass
      });

      await newRole.save();
      roleIdMap.set(role._id.toString(), newRole._id);
      console.log(`  Created: ${role.designationName} (${role.institute})`);
    }

    // Second pass: update reportsTo references
    console.log('\n--- Setting up reporting relationships ---');
    for (const role of appraisalRoles) {
      if (role.reportsTo && role.reportsTo.length > 0) {
        const newRoleId = roleIdMap.get(role._id.toString());
        const newRole = await HierarchyRole.findById(newRoleId);

        newRole.reportsTo = role.reportsTo
          .map(oldReportId => roleIdMap.get(oldReportId.toString()))
          .filter(id => id);

        await newRole.save();
        console.log(`  ${role.designationName} reports to ${role.reportsTo.length} role(s)`);
      }
    }

    console.log('\n========================================');
    console.log('✅ SUCCESS!');
    console.log('========================================');
    console.log(`Source: "${APPRAISAL_HIERARCHY_NAME}" (Appraisal)`);
    console.log(`Created: "${reportingHierarchy.name}" (Reporting)`);
    console.log(`Total roles copied: ${appraisalRoles.length}`);
    console.log(`Status: Active`);
    console.log('========================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error cloning hierarchy:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

// Run the script
cloneAppraisalToReporting();
