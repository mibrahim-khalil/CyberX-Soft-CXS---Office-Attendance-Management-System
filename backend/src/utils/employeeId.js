import Employee from '../models/Employee.js';

export async function genEmpId() {
  const last = await Employee.findOne().sort({ createdAt: -1 });
  let nextNum = 1;
  if (last?.employeeId) {
    const match = last.employeeId.match(/(\d+)$/);
    if (match) {
      nextNum = parseInt(match[1], 10) + 1;
    }
  }
  return 'EMP-' + String(nextNum).padStart(3, '0');
}