import OfficeSettings from '../models/OfficeSettings.js';

// @desc    Get system settings
// @route   GET /api/settings
// @access  Public / Private
export const getSettings = async (req, res) => {
  try {
    let settings = await OfficeSettings.findOne();
    if (!settings) {
      settings = await OfficeSettings.create({
        strictMode: false,
        officeIps: ['127.0.0.1'],
        shiftStart: '09:00',
        lateThreshold: '09:30',
        companyName: 'CyberX Soft'
      });
    }
    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve settings',
      error: error.message
    });
  }
};

// @desc    Update system settings
// @route   PUT /api/settings
// @access  Private / Admin
export const updateSettings = async (req, res) => {
  try {
    const { strictMode, officeIps, shiftStart, lateThreshold, companyName } = req.body;

    let settings = await OfficeSettings.findOne();
    if (!settings) {
      settings = new OfficeSettings();
    }

    if (typeof strictMode === 'boolean') {
      settings.strictMode = strictMode;
    }

    if (officeIps !== undefined) {
      let parsedIps = [];
      if (Array.isArray(officeIps)) {
        parsedIps = officeIps;
      } else if (typeof officeIps === 'string') {
        parsedIps = officeIps.split(',');
      }
      settings.officeIps = parsedIps
        .map(ip => ip.trim())
        .filter(ip => ip.length > 0);
    }

    if (shiftStart) settings.shiftStart = shiftStart.trim();
    if (lateThreshold) settings.lateThreshold = lateThreshold.trim();
    if (companyName) settings.companyName = companyName.trim();

    await settings.save();

    return res.status(200).json({
      success: true,
      data: settings,
      message: 'Settings updated successfully'
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update settings',
      error: error.message
    });
  }
};