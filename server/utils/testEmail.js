import { sendHRNotification } from './emailService.js';

const testEmail = async () => {
    console.log('Attempting to send test HR notification...');

    const dummyData = {
        empId: 'TEST001',
        fullName: 'Test Employee',
        department: 'Testing Dept',
        designation: 'Tester',
        email: 'test@example.com',
        phone: '1234567890',
        dateOfJoining: new Date()
    };

    try {
        await sendHRNotification(dummyData);
        console.log('Test email sequence completed successfully.');
    } catch (error) {
        console.error('Test failed:', error);
    }
};

testEmail();
