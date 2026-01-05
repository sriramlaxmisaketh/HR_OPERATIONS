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

/**
 * Send Early Appraisal Activation Warning Email
 * @param {Object} employeeData - Employee details and reason
 * @returns {Promise<void>}
 */
export const sendEarlyActivationEmail = async (employeeData) => {
  try {
    const {
      fullName,
      email,
      reason,
      expectedDate
    } = employeeData;

    const mailOptions = {
      from: 'gni.hrnotify@gmail.com',
      to: email, // Employee's email
      subject: 'Early Appraisal Activation Notification',
      html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #d32f2f;">⚠️ Early Appraisal Activation Notification</h2>
            <p>Dear <strong>${fullName}</strong>,</p>
            
            <p>Your appraisal has been activated early before the scheduled date (<strong style="color: #d32f2f;">${expectedDate}</strong>).</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #d32f2f; margin: 20px 0;">
              <p style="margin: 0;"><strong>Reason provided:</strong></p>
              <p style="margin-top: 5px; font-style: italic;">"${reason}"</p>
            </div>
            
            <p style="color: #666; font-size: 0.9em;">This action has been notified to Management, Director, and HOD.</p>
            
            <hr style="border: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 0.8em; color: #888;">This is an automated notification from HR System.</p>
          </div>
        `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Early Activation Email sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending Early Activation email:', error);
    // Log error but don't stop execution
  }
};
