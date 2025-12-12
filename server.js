import app from './src/app.js';
import dotenv from 'dotenv';
import pool from './src/config/database.js';

// Import all table init functions
import { initUserTable } from './src/models/User.js';
import { initEmployeeTable } from './src/models/Employee.js';
import { initDepartmentTable } from './src/models/Department.js';
import { initAttendanceTable } from './src/models/Attendance.js';
import { initLeaveRequestTable } from './src/models/LeaveRequest.js';
import { initLeaveBalanceTable } from './src/models/LeaveBalance.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    console.log('Testing database connection...');
    const client = await pool.connect();
    console.log('Database connected successfully');
    client.release();

    console.log('Initializing database tables...');
    // Call all table init functions
    await initUserTable();
    await initEmployeeTable();
    await initDepartmentTable();
    await initAttendanceTable();
    await initLeaveRequestTable();
    await initLeaveBalanceTable();
    console.log('Database tables initialized successfully');

    app.listen(PORT, () => {
      console.log('========================================');
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 API Base URL: http://localhost:${PORT}`);
      console.log(`🩺 Health Check: http://localhost:${PORT}/health`);
      console.log('========================================');
      console.log('\n📋 Available API Endpoints:');
      console.log('  POST   /api/auth/register');
      console.log('  POST   /api/auth/login');
      console.log('  GET    /api/employees');
      console.log('  GET    /api/departments');
      console.log('  POST   /api/attendance/check-in');
      console.log('  GET    /api/dashboard/stats');
      console.log('========================================');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    console.error('Error details:', error);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

startServer();
