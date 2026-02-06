/**
 * Add R&D User via API
 * This script uses the HR API to create an R&D user
 */

import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const createRNDUserViaAPI = async () => {
    try {
        console.log('🔐 Logging in as HR Admin...');

        // Step 1: Login as HR to get token
        const loginResponse = await axios.post(`${API_URL}/auth/login`, {
            employeeId: 'hr_admin',
            password: 'hr123456'
        });

        const token = loginResponse.data.token;
        console.log('✅ HR Admin logged in successfully');

        // Step 2: Create R&D user
        console.log('\n👤 Creating R&D user...');

        const rndUserData = {
            // Basic credentials
            employeeId: 'RND001',
            username: 'rnd_admin',
            password: 'rnd@2024',
            role: 'R&D',

            // Personal Information
            personalInfo: {
                name: 'Dr. Rajesh Kumar',
                fatherName: 'Mr. Suresh Kumar',
                dateOfBirth: '1985-05-20',
                gender: 'Male',
                bloodGroup: 'O+',
                maritalStatus: 'Married'
            },

            // Contact Information
            contactInfo: {
                personalEmail: 'rajesh.kumar@gmail.com',
                officialEmail: 'rnd.admin@gnitc.ac.in',
                mobile: '9876543210',
                alternateMobile: '9876543211',
                permanentAddress: {
                    houseNo: '12-34',
                    street: 'Research Avenue',
                    city: 'Hyderabad',
                    state: 'Telangana',
                    pincode: '500032'
                }
            },

            // Professional Information
            basicInfo: {
                empId: 'RND001',
                name: 'Dr. Rajesh Kumar',
                designation: 'R&D Head',
                branch: 'Research & Development',
                institute: 'GNITC',
                dateOfJoining: '2020-01-15'
            }
        };

        const createResponse = await axios.post(
            `${API_URL}/employees/create`,
            rndUserData,
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('✅ R&D user created successfully!');
        console.log('\n========================================');
        console.log('🎉 R&D USER CREDENTIALS');
        console.log('========================================');
        console.log('\n📋 LOGIN DETAILS:');
        console.log('------------------');
        console.log('Employee ID: rnd_admin');
        console.log('Password:    rnd@2024');
        console.log('Role:        R&D');
        console.log('\n👤 USER PROFILE:');
        console.log('------------------');
        console.log('Name:        Dr. Rajesh Kumar');
        console.log('Emp ID:      RND001');
        console.log('Designation: R&D Head');
        console.log('Email:       rnd.admin@gnitc.ac.in');
        console.log('Mobile:      9876543210');
        console.log('\n🌐 LOGIN URL:');
        console.log('------------------');
        console.log('http://localhost:5173');
        console.log('\n📝 INSTRUCTIONS:');
        console.log('------------------');
        console.log('1. Open http://localhost:5173 in your browser');
        console.log('2. Enter Employee ID: rnd_admin');
        console.log('3. Enter Password: rnd@2024');
        console.log('4. Click Login');
        console.log('5. You will be redirected to R&D Portal Dashboard');
        console.log('\n========================================\n');

    } catch (error) {
        if (error.response) {
            console.error('❌ Error:', error.response.data.message || error.response.data);

            if (error.response.status === 400 && error.response.data.message?.includes('already exists')) {
                console.log('\n⚠️  User already exists! Use these credentials:');
                console.log('========================================');
                console.log('Employee ID: rnd_admin');
                console.log('Password:    rnd@2024');
                console.log('========================================\n');
            }
        } else {
            console.error('❌ Error:', error.message);
        }
    }
};

createRNDUserViaAPI();
