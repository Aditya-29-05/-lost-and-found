const Report = require('../models/Report');
const mongoose = require('mongoose');

/**
 * @desc    Submit an abuse/spam report
 * @route   POST /api/reports
 * @access  Private
 */
const createReport = async (req, res) => {
  try {
    const { targetType, targetId, reason, description } = req.body;

    if (!targetType || !['ITEM', 'CLAIM', 'MESSAGE', 'USER'].includes(targetType)) {
      return res.status(400).json({
        success: false,
        message: 'Valid targetType (ITEM, CLAIM, MESSAGE, USER) is required'
      });
    }

    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid targetId is required'
      });
    }

    const validReasons = ['SPAM', 'INAPPROPRIATE', 'HARASSMENT', 'SUSPICIOUS_CLAIM', 'FRAUD', 'OTHER'];
    if (reason && !validReasons.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: `Reason must be one of: ${validReasons.join(', ')}`
      });
    }

    // Check if user already reported this target
    const existingReport = await Report.findOne({
      reporter: req.user.id,
      targetType,
      targetId,
      status: 'PENDING'
    });

    if (existingReport) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a report for this item/content'
      });
    }

    const report = await Report.create({
      reporter: req.user.id,
      targetType,
      targetId,
      reason: reason || 'OTHER',
      description: description ? description.trim() : ''
    });

    return res.status(201).json({
      success: true,
      message: 'Report submitted successfully. Our team will review it.',
      data: report
    });
  } catch (error) {
    console.error('Create report error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error submitting report'
    });
  }
};

module.exports = {
  createReport
};
