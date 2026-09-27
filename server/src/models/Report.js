const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    targetType: {
      type: String,
      required: true,
      enum: ['ITEM', 'CLAIM', 'MESSAGE', 'USER']
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    reason: {
      type: String,
      required: true,
      enum: ['SPAM', 'INAPPROPRIATE', 'HARASSMENT', 'SUSPICIOUS_CLAIM', 'FRAUD', 'OTHER'],
      default: 'OTHER'
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    status: {
      type: String,
      enum: ['PENDING', 'RESOLVED', 'DISMISSED'],
      default: 'PENDING',
      index: true
    }
  },
  {
    timestamps: true
  }
);

reportSchema.index({ targetType: 1, targetId: 1 });
reportSchema.index({ createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;
