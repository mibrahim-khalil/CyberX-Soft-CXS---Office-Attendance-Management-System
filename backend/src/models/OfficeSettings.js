import mongoose from 'mongoose';

const officeSettingsSchema = new mongoose.Schema(
  {
    enforceOfficeIp: {
      type: Boolean,
      default: false
    },
    officeIps: {
      type: [String],
      default: ['127.0.0.1', '::1']
    },
    officeStartTime: {
      type: String,
      default: '09:00:00'
    },
    lateThresholdTime: {
      type: String,
      default: '09:30:00'
    }
  },
  { timestamps: true }
);

export default mongoose.model('OfficeSettings', officeSettingsSchema);