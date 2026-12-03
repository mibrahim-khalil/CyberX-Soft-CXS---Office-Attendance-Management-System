import ActivityLog from '../models/ActivityLog.js';

export async function logAct(userId, action, affectedRecord = '', description = '') {
  try {
    await ActivityLog.create({
      userId,
      action,
      affectedRecord,
      description,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Audit log failed:', error);
  }
}