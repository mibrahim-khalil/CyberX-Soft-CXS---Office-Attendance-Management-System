import mongoose from 'mongoose';

const adminWorkLogSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'employeeModel',
      required: true
    },
    employeeModel: {
      type: String,
      required: true,
      enum: ['Employee', 'User'],
      default: 'Employee'
    },
    employeeNameCache: {
      type: String,
      trim: true
    },
    employeeCodeCache: {
      type: String,
      trim: true
    },
    departmentCache: {
      type: String,
      trim: true
    },
    date: {
      type: Date,
      required: true,
      default: Date.now
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    workAccomplished: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: ['Development', 'Bug Fix', 'Design', 'Meeting', 'Research', 'DevOps', 'Documentation', 'Review', 'Other'],
      default: 'Development'
    },
    rating: {
      type: String,
      enum: ['Exceptional', 'Good', 'Satisfactory', 'Needs Improvement', 'Under Review'],
      default: 'Good'
    },
    hoursSpent: {
      type: Number,
      min: 0,
      default: 0
    },
    deliverableLink: {
      type: String,
      trim: true,
      default: ''
    },
    confidentialNotes: {
      type: String,
      trim: true,
      default: ''
    },
    loggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

adminWorkLogSchema.index({ date: -1, employee: 1 });
adminWorkLogSchema.index({ rating: 1 });

const AdminWorkLog = mongoose.model('AdminWorkLog', adminWorkLogSchema);
export default AdminWorkLog;