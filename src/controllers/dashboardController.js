import pool from '../config/database.js';
import moment from 'moment';
import { successResponse } from '../utils/responseHandler.js';

// ------------------------------
// Get dashboard statistics
// ------------------------------
export const getDashboardStats = async (req, res, next) => {
  try {
    const today = moment().format('YYYY-MM-DD');
    const startOfMonth = moment().startOf('month').format('YYYY-MM-DD');
    const endOfMonth = moment().endOf('month').format('YYYY-MM-DD');

    // Total employees
    const { rows: totalEmployeesRows } = await pool.query(
      "SELECT COUNT(*) FROM employees WHERE status='active'"
    );
    const totalEmployees = parseInt(totalEmployeesRows[0].count);

    // Total departments
    const { rows: totalDepartmentsRows } = await pool.query(
      "SELECT COUNT(*) FROM departments"
    );
    const totalDepartments = parseInt(totalDepartmentsRows[0].count);

    // Today's attendance
    const { rows: todayAttendanceRows } = await pool.query(
      `SELECT COUNT(*) FROM attendance 
       WHERE date=$1 AND status IN ('present','late','half_day')`,
      [today]
    );
    const todayAttendance = parseInt(todayAttendanceRows[0].count);

    // Pending leaves
    const { rows: pendingLeavesRows } = await pool.query(
      `SELECT COUNT(*) FROM leave_requests WHERE status='pending'`
    );
    const pendingLeaves = parseInt(pendingLeavesRows[0].count);

    // Monthly attendance summary
    const { rows: monthlyAttendanceRows } = await pool.query(
      `SELECT status FROM attendance 
       WHERE date BETWEEN $1 AND $2`,
      [startOfMonth, endOfMonth]
    );

    const attendanceSummary = {
      present: monthlyAttendanceRows.filter(a => a.status === 'present').length,
      absent: monthlyAttendanceRows.filter(a => a.status === 'absent').length,
      late: monthlyAttendanceRows.filter(a => a.status === 'late').length,
      halfDay: monthlyAttendanceRows.filter(a => a.status === 'half_day').length
    };

    // Department stats
    const { rows: departmentsRows } = await pool.query(
      `SELECT d.id, d.name, d.description, d.manager_id,
              u.name AS manager_name
       FROM departments d
       LEFT JOIN users u ON d.manager_id=u.id`
    );

    // Count employees per department
    const departmentStats = [];
    for (const dept of departmentsRows) {
      const { rows: empCountRows } = await pool.query(
        `SELECT COUNT(*) FROM employees 
         WHERE department_id=$1 AND status='active'`,
        [dept.id]
      );
      departmentStats.push({
        id: dept.id,
        name: dept.name,
        description: dept.description,
        manager: { id: dept.manager_id, name: dept.manager_name },
        employeeCount: parseInt(empCountRows[0].count)
      });
    }

    // Recent leave requests (last 7 days)
    const sevenDaysAgo = moment().subtract(7, 'days').format('YYYY-MM-DD');
    const { rows: recentLeavesRows } = await pool.query(
      `SELECT lr.id, lr.employee_id, lr.leave_type, lr.status, lr.created_at,
              e.employee_code, u.name AS employee_name
       FROM leave_requests lr
       JOIN employees e ON lr.employee_id=e.id
       JOIN users u ON e.user_id=u.id
       WHERE lr.created_at >= $1
       ORDER BY lr.created_at DESC
       LIMIT 10`,
      [sevenDaysAgo]
    );

    return successResponse(res, {
      stats: {
        totalEmployees,
        totalDepartments,
        todayAttendance,
        pendingLeaves,
        attendanceRate: totalEmployees > 0 ? ((todayAttendance / totalEmployees) * 100).toFixed(2) : 0
      },
      attendanceSummary,
      departmentStats,
      recentActivities: recentLeavesRows
    }, 'Dashboard statistics retrieved');

  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get attendance summary
// ------------------------------
export const getAttendanceSummary = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate || moment().startOf('month').format('YYYY-MM-DD');
    const end = endDate || moment().endOf('month').format('YYYY-MM-DD');

    const { rows: attendanceRows } = await pool.query(
      `SELECT a.date, a.status, e.department_id, d.name AS department_name
       FROM attendance a
       JOIN employees e ON a.employee_id=e.id
       LEFT JOIN departments d ON e.department_id=d.id
       WHERE a.date BETWEEN $1 AND $2`,
      [start, end]
    );

    const departmentSummary = {};
    const dailySummary = {};

    attendanceRows.forEach(record => {
      const date = moment(record.date).format('YYYY-MM-DD');
      const deptName = record.department_name || 'Unassigned';

      // Department summary
      if (!departmentSummary[deptName]) departmentSummary[deptName] = { present:0, absent:0, late:0, halfDay:0, total:0 };
      departmentSummary[deptName][record.status] = (departmentSummary[deptName][record.status] || 0) + 1;
      departmentSummary[deptName].total++;

      // Daily summary
      if (!dailySummary[date]) dailySummary[date] = { present:0, absent:0, late:0, halfDay:0, total:0 };
      dailySummary[date][record.status] = (dailySummary[date][record.status] || 0) + 1;
      dailySummary[date].total++;
    });

    const deptSummaryArray = Object.entries(departmentSummary).map(([name, stats]) => ({ department: name, ...stats }));
    const dailySummaryArray = Object.entries(dailySummary).map(([date, stats]) => ({ date, ...stats })).sort((a,b)=>a.date.localeCompare(b.date));

    return successResponse(res, {
      period: { start, end },
      departmentSummary: deptSummaryArray,
      dailySummary: dailySummaryArray,
      totalRecords: attendanceRows.length
    }, 'Attendance summary retrieved');

  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get department statistics
// ------------------------------
export const getDepartmentStats = async (req, res, next) => {
  try {
    const { rows: departmentsRows } = await pool.query(
      `SELECT d.id, d.name, d.description, d.parent_id, d.manager_id,
              u.name AS manager_name, u.email AS manager_email
       FROM departments d
       LEFT JOIN users u ON d.manager_id=u.id`
    );

    const departmentStats = [];

    for (const dept of departmentsRows) {
      // Count direct employees
      const { rows: directEmpRows } = await pool.query(
        `SELECT id, salary FROM employees WHERE department_id=$1 AND status='active'`,
        [dept.id]
      );

      // Count child department employees
      const { rows: childDeptRows } = await pool.query(
        `SELECT id FROM departments WHERE parent_id=$1`,
        [dept.id]
      );

      let childEmpCount = 0;
      for (const child of childDeptRows) {
        const { rows: childEmpRows } = await pool.query(
          `SELECT COUNT(*) FROM employees WHERE department_id=$1 AND status='active'`,
          [child.id]
        );
        childEmpCount += parseInt(childEmpRows[0].count);
      }

      const totalEmployees = directEmpRows.length + childEmpCount;
      const totalSalary = directEmpRows.reduce((sum, emp)=>sum+(parseFloat(emp.salary)||0),0);
      const avgSalary = directEmpRows.length>0 ? (totalSalary/directEmpRows.length).toFixed(2) : 0;

      departmentStats.push({
        id: dept.id,
        name: dept.name,
        description: dept.description,
        manager: { id: dept.manager_id, name: dept.manager_name, email: dept.manager_email },
        directEmployees: directEmpRows.length,
        childDepartments: childDeptRows.length,
        employeeCount: totalEmployees,
        avgSalary: parseFloat(avgSalary),
        hierarchy: dept.parent_id ? 'Child' : 'Parent'
      });
    }

    return successResponse(res, {
      departments: departmentStats,
      totalDepartments: departmentsRows.length
    }, 'Department statistics retrieved');

  } catch (error) {
    next(error);
  }
};
