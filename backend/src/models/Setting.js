const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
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

module.exports = mongoose.model('Setting', settingSchema);