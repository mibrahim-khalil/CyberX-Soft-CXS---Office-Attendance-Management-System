import mongoose from 'mongoose';

const breakSchema = new mongoose.Schema({
  startTime: { type: String, required: true },
  endTime: { type: String },
  durationMinutes: { type: Number, default: 0 },
  durationSeconds: { type: Number, default: 0 },
  reason: { type: String, default: 'General Break' }
});

const attendanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    dateOnly: {
      type: String, // YYYY-MM-DD
      required: true
    },
    checkIn: {
      type: String // HH:MM:SS
    },
    checkOut: {
      type: String // HH:MM:SS
    },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late', 'Half Day', 'Leave', 'Official Duty', 'Holiday'],
      default: 'Present'
    },
    absenceReason: {
      type: String
    },
    remarks: {
      type: String
    },
    isOnBreak: {
      type: Boolean,
      default: false
    },
    currentBreakStart: {
      type: String
    },
    breaks: [breakSchema],
    totalBreakMinutes: {
      type: Number,
      default: 0
    },
    totalBreakSeconds: {
      type: Number,
      default: 0
    },
    grossWorkingHours: {
      type: Number,
      default: 0
    },
    workingHours: {
      type: Number,
      default: 0
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

// Ensure unique attendance per employee per day
attendanceSchema.index({ employeeId: 1, dateOnly: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);