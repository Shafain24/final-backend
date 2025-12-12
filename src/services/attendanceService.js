import pool from '../config/database.js';
import moment from 'moment';

// -----------------------------
// Calculate work hours
// -----------------------------
export const calculateWorkHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;

  const checkInTime = moment(checkIn, 'HH:mm:ss');
  const checkOutTime = moment(checkOut, 'HH:mm:ss');

  if (checkOutTime.isBefore(checkInTime)) {
    // Overnight shift
    checkOutTime.add(1, 'day');
  }

  const duration = moment.duration(checkOutTime.diff(checkInTime));
  return duration.asHours();
};

// -----------------------------
// Determine attendance status
// -----------------------------
export const calculateAttendanceStatus = (checkIn, checkOut) => {
  if (!checkIn) return 'absent';

  const checkInTime = moment(checkIn, 'HH:mm:ss');
  const lateThreshold = moment('09:30:00', 'HH:mm:ss');

  if (checkInTime.isAfter(lateThreshold)) return 'late';

  if (checkOut) {
    const workHours = calculateWorkHours(checkIn, checkOut);
    if (workHours && workHours < 4) return 'half_day';
  }

  return 'present';
};

// -----------------------------
// Get monthly attendance for employee
// -----------------------------
export const getMonthlyAttendance = async (employeeId, year, month) => {
  const startDate = moment(`${year}-${month}-01`).startOf('month').format('YYYY-MM-DD');
  const endDate = moment(startDate).endOf('month').format('YYYY-MM-DD');

  // Fetch attendance from DB
  const result = await pool.query(
    `SELECT * FROM attendance 
     WHERE employee_id = $1 
     AND date BETWEEN $2 AND $3
     ORDER BY date ASC`,
    [employeeId, startDate, endDate]
  );
  const attendance = result.rows;

  const daysInMonth = moment(startDate).daysInMonth();
  const monthlyData = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const currentDate = moment(`${year}-${month}-${day.toString().padStart(2, '0')}`);
    const record = attendance.find(r => moment(r.date).isSame(currentDate, 'day'));

    monthlyData.push({
      date: currentDate.format('YYYY-MM-DD'),
      day,
      weekday: currentDate.format('ddd'),
      checkIn: record?.check_in || null,
      checkOut: record?.check_out || null,
      status: record?.status || (currentDate.isBefore(moment(), 'day') ? 'absent' : 'future'),
      workHours: record?.work_hours || 0,
      notes: record?.notes || null
    });
  }

  return monthlyData;
};

// -----------------------------
// Get attendance summary
// -----------------------------
export const getAttendanceSummary = async (employeeId, year, month) => {
  const monthlyData = await getMonthlyAttendance(employeeId, year, month);

  const summary = {
    totalDays: monthlyData.length,
    present: monthlyData.filter(d => d.status === 'present').length,
    absent: monthlyData.filter(d => d.status === 'absent').length,
    late: monthlyData.filter(d => d.status === 'late').length,
    halfDay: monthlyData.filter(d => d.status === 'half_day').length,
    future: monthlyData.filter(d => d.status === 'future').length,
    totalWorkHours: monthlyData.reduce((sum, d) => sum + (d.workHours || 0), 0),
    averageWorkHours: 0
  };

  const workedDays = monthlyData.filter(d => ['present', 'late', 'half_day'].includes(d.status)).length;
  summary.averageWorkHours = workedDays > 0 ? summary.totalWorkHours / workedDays : 0;

  return summary;
};
