import pool from '../config/database.js';
import moment from 'moment';

// -----------------------------
// System Statistics
// -----------------------------
export const getSystemStats = async () => {
  try {
    const today = moment().format('YYYY-MM-DD');

    // Total employees
    const totalEmployeesResult = await pool.query(`SELECT COUNT(*) FROM employees`);
    const totalEmployees = parseInt(totalEmployeesResult.rows[0].count, 10);

    // Total departments
    const totalDepartmentsResult = await pool.query(`SELECT COUNT(*) FROM departments`);
    const totalDepartments = parseInt(totalDepartmentsResult.rows[0].count, 10);

    // Today's attendance (present, late, half_day)
    const todayAttendanceResult = await pool.query(
      `SELECT COUNT(*) FROM attendance WHERE date = $1 AND status IN ('present', 'late', 'half_day')`,
      [today]
    );
    const todayAttendance = parseInt(todayAttendanceResult.rows[0].count, 10);

    // Pending leaves
    const pendingLeavesResult = await pool.query(
      `SELECT COUNT(*) FROM leave_requests WHERE status = 'pending'`
    );
    const pendingLeaves = parseInt(pendingLeavesResult.rows[0].count, 10);

    // Active employees
    const activeEmployeesResult = await pool.query(
      `SELECT COUNT(*) FROM employees WHERE status = 'active'`
    );
    const activeEmployees = parseInt(activeEmployeesResult.rows[0].count, 10);

    return {
      totalEmployees,
      totalDepartments,
      todayAttendance,
      pendingLeaves,
      activeEmployees,
      attendanceRate: totalEmployees > 0
        ? parseFloat(((todayAttendance / totalEmployees) * 100).toFixed(2))
        : 0
    };
  } catch (error) {
    throw error;
  }
};

// -----------------------------
// Monthly Attendance Stats
// -----------------------------
export const getMonthlyAttendanceStats = async (year, month) => {
  try {
    const startDate = moment(`${year}-${month}-01`).format('YYYY-MM-DD');
    const endDate = moment(startDate).endOf('month').format('YYYY-MM-DD');

    const attendanceResult = await pool.query(
      `SELECT status, COUNT(*) AS count
       FROM attendance
       WHERE date BETWEEN $1 AND $2
       GROUP BY status`,
      [startDate, endDate]
    );

    const stats = { present: 0, absent: 0, late: 0, halfDay: 0, totalRecords: 0 };
    attendanceResult.rows.forEach(row => {
      if (row.status === 'present') stats.present = parseInt(row.count, 10);
      if (row.status === 'absent') stats.absent = parseInt(row.count, 10);
      if (row.status === 'late') stats.late = parseInt(row.count, 10);
      if (row.status === 'half_day') stats.halfDay = parseInt(row.count, 10);
      stats.totalRecords += parseInt(row.count, 10);
    });

    return stats;
  } catch (error) {
    throw error;
  }
};

// -----------------------------
// Department-wise Stats
// -----------------------------
export const getDepartmentWiseStats = async () => {
  try {
    const departmentsResult = await pool.query(`SELECT * FROM departments`);
    const departments = departmentsResult.rows;

    const departmentStats = [];
    for (let dept of departments) {
      const employeesResult = await pool.query(
        `SELECT e.*, u.name AS user_name
         FROM employees e
         JOIN users u ON e.user_id = u.id
         WHERE e.department_id = $1 AND e.status = 'active'`,
        [dept.id]
      );

      const employees = employeesResult.rows;
      const totalSalary = employees.reduce((sum, emp) => sum + (parseFloat(emp.salary) || 0), 0);
      const avgSalary = employees.length > 0 ? parseFloat((totalSalary / employees.length).toFixed(2)) : 0;

      departmentStats.push({
        id: dept.id,
        name: dept.name,
        employeeCount: employees.length,
        avgSalary,
        manager: dept.manager_id ? 'Has Manager' : 'No Manager'
      });
    }

    return departmentStats;
  } catch (error) {
    throw error;
  }
};

// -----------------------------
// Recent Activities
// -----------------------------
export const getRecentActivities = async (limit = 10) => {
  try {
    const sevenDaysAgo = moment().subtract(7, 'days').format('YYYY-MM-DD');

    // Recent leaves
    const recentLeavesResult = await pool.query(
      `SELECT lr.*, e.id AS employee_id, u.name AS user_name
       FROM leave_requests lr
       JOIN employees e ON lr.employee_id = e.id
       JOIN users u ON e.user_id = u.id
       WHERE lr.created_at >= $1
       ORDER BY lr.created_at DESC
       LIMIT $2`,
      [sevenDaysAgo, limit]
    );
    const recentLeaves = recentLeavesResult.rows;

    // Recent employees
    const recentEmployeesResult = await pool.query(
      `SELECT e.*, u.name AS user_name, u.email
       FROM employees e
       JOIN users u ON e.user_id = u.id
       WHERE e.created_at >= $1
       ORDER BY e.created_at DESC
       LIMIT $2`,
      [sevenDaysAgo, limit]
    );
    const recentEmployees = recentEmployeesResult.rows;

    return {
      recentLeaves,
      recentEmployees,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    throw error;
  }
};

// -----------------------------
// Leave Trends (last N months)
// -----------------------------
export const getLeaveTrends = async (months = 6) => {
  try {
    const endDate = moment();
    const startDate = moment().subtract(months - 1, 'months');

    const trends = [];
    let current = moment(startDate);

    while (current.isSameOrBefore(endDate, 'month')) {
      const startOfMonth = current.clone().startOf('month').format('YYYY-MM-DD');
      const endOfMonth = current.clone().endOf('month').format('YYYY-MM-DD');

      const leavesResult = await pool.query(
        `SELECT COUNT(*) AS count FROM leave_requests
         WHERE start_date BETWEEN $1 AND $2 OR end_date BETWEEN $1 AND $2`,
        [startOfMonth, endOfMonth]
      );
      const leaveCount = parseInt(leavesResult.rows[0].count, 10);

      trends.push({
        month: current.format('MMM YYYY'),
        year: current.year(),
        monthNumber: current.month() + 1,
        leaveCount
      });

      current.add(1, 'month');
    }

    return trends;
  } catch (error) {
    throw error;
  }
};
