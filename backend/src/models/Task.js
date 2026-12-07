import mongoose from 'mongoose';

const workLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    userName: {
      type: String,
      required: true
    },
    userRole: {
      type: String,
      default: 'employee'
    },
    entryType: {
      type: String,
      enum: ['progress_update', 'admin_request'],
      default: 'progress_update'
    },
    note: {
      type: String,
      required: [true, 'Note or request description is required'],
      trim: true
    },
    progressPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    workLink: {
      type: String,
      trim: true,
      default: ''
    },
    statusAtLog: {
      type: String,
      enum: ['To Do', 'In Progress', 'In Review', 'Completed'],
      default: 'In Progress'
    },
    loggedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'assignedToModel',
      required: [true, 'Task must be assigned to an employee']
    },
    assignedToModel: {
      type: String,
      enum: ['Employee', 'User'],
      default: 'Employee'
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    isSelfInitiated: {
      type: Boolean,
      default: false
    },
    hasPendingRequest: {
      type: Boolean,
      default: false
    },
    lastAdminRequestNote: {
      type: String,
      default: ''
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium'
    },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'In Review', 'Completed'],
      default: 'To Do'
    },
    category: {
      type: String,
      trim: true,
      default: 'General'
    },
    dueDate: {
      type: Date,
      default: null
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    workLogs: [workLogSchema]
  },
  {
    timestamps: true
  }
);

const Task = mongoose.model('Task', taskSchema);
export default Task;