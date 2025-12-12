import { createObjectCsvWriter } from 'csv-writer';
import path from 'path';
import fs from 'fs';
import moment from 'moment';

export const exportEmployeesToCSV = async (employees, filters = {}) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filepath = path.resolve('./exports', `employees-export-${timestamp}.csv`);
  
  if (!fs.existsSync('./exports')) {
    fs.mkdirSync('./exports', { recursive: true });
  }

  const csvWriter = createObjectCsvWriter({
    path: filepath,
    header: [
      { id: 'employeeCode', title: 'EMPLOYEE_CODE' },
      { id: 'name', title: 'NAME' },
      { id: 'email', title: 'EMAIL' },
      { id: 'department', title: 'DEPARTMENT' },
      { id: 'position', title: 'POSITION' },
      { id: 'salary', title: 'SALARY' },
      { id: 'joinDate', title: 'JOIN_DATE' },
      { id: 'status', title: 'STATUS' },
      { id: 'phone', title: 'PHONE' },
      { id: 'createdAt', title: 'CREATED_AT' }
    ]
  });

  const records = employees.map(emp => ({
    employeeCode: emp.employeeCode,
    name: emp.user?.name || '',
    email: emp.user?.email || '',
    department: emp.department?.name || 'Not assigned',
    position: emp.position || '',
    salary: parseFloat(emp.salary || 0).toFixed(2),
    joinDate: moment(emp.joinDate).format('YYYY-MM-DD'),
    status: emp.status,
    phone: emp.phone || '',
    createdAt: moment(emp.createdAt).format('YYYY-MM-DD')
  }));

  await csvWriter.writeRecords(records);

  return {
    filename: path.basename(filepath),
    filepath,
    recordCount: records.length,
    filters
  };
};
