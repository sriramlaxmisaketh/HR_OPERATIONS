import nodemailer from 'nodemailer';

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'gni.hrnotify@gmail.com',
    pass: process.env.EMAIL_PASS // App Password provided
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
/**
 * Send Welcome Email with Credentials
 * @param {Object} employeeData - Employee details (name, employeeId, password, loginUrl)
 * @returns {Promise<void>}
 */
export const sendWelcomeEmail = async (employeeData) => {
  try {
    const {
      name,
      email,
      username: employeeId, // Accept 'username' for backward compatibility, treat as Employee ID
      password,
      loginUrl
    } = employeeData;

    const mailOptions = {
      from: 'gni.hrnotify@gmail.com',
      to: email,
      subject: 'Welcome to Guru Nanak Institutions - HR Portal Credentials',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background-color: #d32f2f; color: #ffffff; padding: 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
            .content { padding: 40px 30px; color: #333333; line-height: 1.6; }
            .welcome-text { font-size: 18px; margin-bottom: 20px; color: #2c3e50; }
            .credentials-box { background-color: #f8f9fa; border-left: 4px solid #d32f2f; padding: 20px; margin: 25px 0; border-radius: 4px; }
            .credential-item { margin: 10px 0; font-size: 16px; }
            .credential-label { font-weight: bold; color: #555; width: 100px; display: inline-block; }
            .credential-value { font-family: 'Consolas', monospace; color: #d32f2f; background: #fff; padding: 2px 6px; border-radius: 4px; border: 1px solid #eee; }
            .btn-container { text-align: center; margin-top: 35px; }
            .btn { background-color: #d32f2f; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 50px; font-weight: bold; font-size: 16px; display: inline-block; box-shadow: 0 4px 6px rgba(211, 47, 47, 0.3); transition: all 0.3s ease; }
            .btn:hover { background-color: #b71c1c; transform: translateY(-2px); box-shadow: 0 6px 8px rgba(211, 47, 47, 0.4); }
            .footer { background-color: #2c3e50; color: #ecf0f1; padding: 20px; text-align: center; font-size: 14px; }
            .footer a { color: #ecf0f1; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to Guru Nanak Institutions</h1>
            </div>
            <div class="content">
              <p class="welcome-text">Dear <strong>${name}</strong>,</p>
              <p>We are delighted to welcome you to the team! Your official account for the <strong>GNI HR Portal</strong> has been successfully created.</p>
              <p>You can now access your dashboard to manage your profile, view appraisals, and stay connected with the institution's updates.</p>
              
              <div class="credentials-box">
                <div class="credential-item">
                  <span class="credential-label">Employee ID:</span>
                  <span class="credential-value">${employeeId}</span>
                </div>
                <div class="credential-item">
                  <span class="credential-label">Password:</span>
                  <span class="credential-value">${password}</span>
                </div>
              </div>
              
              <p style="font-size: 14px; color: #666;">
                <em>*For security reasons, we recommend changing your password after your first login.</em>
              </p>

              <div class="btn-container">
                <a href="${loginUrl}" class="btn">Login to HR Portal</a>
              </div>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} Guru Nanak Institutions. All rights reserved.</p>
              <p>Need help? Contact <a href="mailto:hr@gniindia.org">hr@gniindia.org</a></p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome Email sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('FAILED to send Welcome email:', error);
    console.error('Error Stack:', error.stack);
    if (error.response) {
      console.error('SMTP Response:', error.response);
    }
    // We swallow the error so the API request doesn't fail, but we log it for debugging
  }
};

/**
 * Send Password Reset OTP Email
 * @param {Object} data - { email, otp, name }
 * @returns {Promise<void>}
 */
export const sendPasswordResetOTP = async ({ email, otp, name }) => {
  try {
    const mailOptions = {
      from: 'gni.hrnotify@gmail.com',
      to: email,
      subject: 'Password Reset OTP - Guru Nanak Institutions',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #d32f2f 0%, #b71c1c 100%); color: #ffffff; padding: 35px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
            .header p { margin: 8px 0 0; opacity: 0.9; font-size: 14px; }
            .content { padding: 40px 30px; color: #333333; line-height: 1.6; text-align: center; }
            .otp-container { background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 16px; padding: 30px; margin: 30px 0; border: 2px dashed #d32f2f; }
            .otp-label { font-size: 14px; color: #666; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px; }
            .otp-code { display: flex; justify-content: center; gap: 12px; }
            .otp-digit { background: #ffffff; border: 2px solid #d32f2f; border-radius: 12px; width: 60px; height: 70px; display: inline-flex; align-items: center; justify-content: center; font-size: 32px; font-weight: bold; color: #d32f2f; box-shadow: 0 4px 8px rgba(211, 47, 47, 0.15); }
            .timer-warning { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px 20px; margin: 25px 0; border-radius: 4px; text-align: left; }
            .timer-warning strong { color: #856404; }
            .security-note { font-size: 13px; color: #888; margin-top: 25px; padding: 15px; background: #f8f9fa; border-radius: 8px; }
            .footer { background-color: #2c3e50; color: #ecf0f1; padding: 20px; text-align: center; font-size: 13px; }
            .footer a { color: #ecf0f1; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Password Reset Request</h1>
              <p>Guru Nanak Institutions HR Portal</p>
            </div>
            <div class="content">
              <p style="font-size: 18px; margin-bottom: 10px;">Hello <strong>${name || 'User'}</strong>,</p>
              <p>We received a request to reset your password. Use the OTP below to proceed:</p>
              
              <div class="otp-container">
                <div class="otp-label">Your One-Time Password</div>
                <div class="otp-code">
                  ${String(otp).split('').map(digit => `<span class="otp-digit">${digit}</span>`).join('')}
                </div>
              </div>
              
              <div class="timer-warning">
                <strong>⏱️ This OTP expires in 10 minutes.</strong><br>
                Please enter this code on the password reset page to continue.
              </div>
              
              <div class="security-note">
                🔒 <strong>Security Notice:</strong> If you didn't request this password reset, please ignore this email. Your account remains secure, and no changes have been made.
              </div>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} Guru Nanak Institutions. All rights reserved.</p>
              <p>Need help? Contact <a href="mailto:hr@gniindia.org">hr@gniindia.org</a></p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Password Reset OTP Email sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('FAILED to send Password Reset OTP email:', error);
    throw error;
  }
};

/**
 * Send Email Change OTP Email
 * @param {Object} data - { email, otp, name }
 * @returns {Promise<void>}
 */
export const sendEmailChangeOTP = async ({ email, otp, name }) => {
  try {
    const mailOptions = {
      from: 'gni.hrnotify@gmail.com',
      to: email,
      subject: 'Verify Your New Email Address - Guru Nanak Institutions',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: #ffffff; padding: 35px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
            .header p { margin: 8px 0 0; opacity: 0.9; font-size: 14px; }
            .content { padding: 40px 30px; color: #333333; line-height: 1.6; text-align: center; }
            .otp-container { background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border-radius: 16px; padding: 30px; margin: 30px 0; border: 2px dashed #3b82f6; }
            .otp-label { font-size: 14px; color: #666; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px; }
            .otp-code { display: flex; justify-content: center; gap: 10px; }
            .otp-digit { background: #ffffff; border: 2px solid #3b82f6; border-radius: 10px; width: 45px; height: 55px; display: inline-flex; align-items: center; justify-content: center; font-size: 26px; font-weight: bold; color: #1e3a8a; box-shadow: 0 4px 8px rgba(59, 130, 246, 0.15); }
            .timer-warning { background-color: #dbeafe; border-left: 4px solid #3b82f6; padding: 15px 20px; margin: 25px 0; border-radius: 4px; text-align: left; }
            .timer-warning strong { color: #1e40af; }
            .security-note { font-size: 13px; color: #888; margin-top: 25px; padding: 15px; background: #f8f9fa; border-radius: 8px; }
            .footer { background-color: #1e293b; color: #e2e8f0; padding: 20px; text-align: center; font-size: 13px; }
            .footer a { color: #93c5fd; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📧 Verify Your New Email</h1>
              <p>Guru Nanak Institutions HR Portal</p>
            </div>
            <div class="content">
              <p style="font-size: 18px; margin-bottom: 10px;">Hello <strong>${name || 'User'}</strong>,</p>
              <p>You've requested to change your official email address. Please verify this new email by entering the OTP below:</p>
              
              <div class="otp-container">
                <div class="otp-label">Verification Code</div>
                <div class="otp-code">
                  ${String(otp).split('').map(digit => `<span class="otp-digit">${digit}</span>`).join('')}
                </div>
              </div>
              
              <div class="timer-warning">
                <strong>⏱️ This code expires in 10 minutes.</strong><br>
                Enter this code in the HR portal to complete your email change.
              </div>
              
              <div class="security-note">
                🔒 <strong>Important:</strong> This email will become your official contact and password recovery email. If you didn't request this change, please contact HR immediately.
              </div>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} Guru Nanak Institutions. All rights reserved.</p>
              <p>Need help? Contact <a href="mailto:hr@gniindia.org">hr@gniindia.org</a></p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email Change OTP Email sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('FAILED to send Email Change OTP email:', error);
    throw error;
  }
};

