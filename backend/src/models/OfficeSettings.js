import mongoose from 'mongoose';

const officeSettingsSchema = new mongoose.Schema(
  {
    strictMode: {
      type: Boolean,
      default: false
    },
    officeIps: {
      type: [String],
      default: ['127.0.0.1']
    },
    shiftStart: {
      type: String,
      default: '09:00'
    },
    lateThreshold: {
      type: String,
      default: '09:30'
    },
    companyName: {
      type: String,
      default: 'CyberX Soft'
    }
  },
  {
    timestamps: true
  }
);

const OfficeSettings = mongoose.models.OfficeSettings || mongoose.model('OfficeSettings', officeSettingsSchema);
export default OfficeSettings;