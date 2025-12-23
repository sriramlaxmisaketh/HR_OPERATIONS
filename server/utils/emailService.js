import nodemailer from 'nodemailer';

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'gni.hrnotify@gmail.com',
    pass: 'yxwm awax dbfk mskg' // App Password provided
  }
});

/**
 * Send email notification to HR about Pending Verification
 * @param {Object} employeeData - Employee details
 * @returns {Promise<void>}
 */
export const sendHRNotification = async (employeeData) => {
  try {
    const {
      empId,
      fullName,
      department,
      designation,
      email,
      phone,
      dateOfJoining
    } = employeeData;

    const mailOptions = {
        from: 'gni.hrnotify@gmail.com',
        to: 'gni.hrnotify@gmail.com',
        subject: 'Pending HR Verification: Master Data Submitted',
        html: `
          <h3>Pending HR Verification: Master Data Submitted</h3>
          <p>An employee has submitted their master data for verification.</p>
          <p><strong>Employee Details:</strong></p>
          <ul>
            <li><strong>Emp ID:</strong> ${empId || 'N/A'}</li>
            <li><strong>Full Name:</strong> ${fullName}</li>
            <li><strong>Department:</strong> ${department}</li>
            <li><strong>Designation:</strong> ${designation}</li>
            <li><strong>Email:</strong> ${email}</li>
            <li><strong>Phone:</strong> ${phone}</li>
            <li><strong>Date of Joining:</strong> ${dateOfJoining ? new Date(dateOfJoining).toDateString() : 'N/A'}</li>
          </ul>
          <p>Please login to the HR Dashboard to review and verify.</p>
        `
      };

    const info = await transporter.sendMail(mailOptions);
    console.log('HR Notification Email sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending HR notification email:', error);
    // We don't want to block the flow if email fails, but we should log it
    // Throwing error here is optional depending on whether we want to fail the request
    throw error;
  }
};
