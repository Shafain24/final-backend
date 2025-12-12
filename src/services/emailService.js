import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export const sendWelcomeEmail = async (to, name) => {
  try {
    const mailOptions = {
      from: process.env.SMTP_USER,
      to,
      subject: 'Welcome to Employee Management System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Welcome to Employee Management System, ${name}!</h2>
          <p>Your account has been successfully created.</p>
          <p>You can now login to the system using your credentials.</p>
          <p>If you have any questions, please contact your HR department.</p>
          <br>
          <p>Best regards,<br>Employee Management System Team</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return false;
  }
};

export const sendLeaveStatusEmail = async (to, employeeName, leaveDetails, status) => {
  try {
    const mailOptions = {
      from: process.env.SMTP_USER,
      to,
      subject: `Your Leave Request has been ${status}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${status === 'approved' ? '#28a745' : '#dc3545'};">Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}</h2>
          <p>Dear ${employeeName},</p>
          <p>Your leave request has been <strong>${status}</strong>.</p>
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <h4>Leave Details:</h4>
            <p><strong>Type:</strong> ${leaveDetails.leaveType}</p>
            <p><strong>From:</strong> ${leaveDetails.startDate}</p>
            <p><strong>To:</strong> ${leaveDetails.endDate}</p>
            <p><strong>Days:</strong> ${leaveDetails.days}</p>
            <p><strong>Reason:</strong> ${leaveDetails.reason || 'Not specified'}</p>
          </div>
          <p>If you have any questions, please contact your manager.</p>
          <br>
          <p>Best regards,<br>Employee Management System</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending leave status email:', error);
    return false;
  }
};

export const sendPasswordResetEmail = async (to, resetToken) => {
  try {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    
    const mailOptions = {
      from: process.env.SMTP_USER,
      to,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Password Reset Request</h2>
          <p>You requested to reset your password. Click the link below to reset it:</p>
          <p style="margin: 20px 0;">
            <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
          </p>
          <p>If you didn't request this, please ignore this email.</p>
          <p>This link will expire in 1 hour.</p>
          <br>
          <p>Best regards,<br>Employee Management System</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
};