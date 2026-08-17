const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item reference is required']
    },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Claimant reference is required']
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required']
    },
    message: {
      type: String,
      required: [true, 'Claim message/proof is required'],
      trim: true,
      minlength: [10, 'Message must be at least 10 characters long'],
      maxlength: [500, 'Message cannot exceed 500 characters']
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ['PENDING', 'APPROVED', 'REJECTED'],
        message: 'Status must be PENDING, APPROVED, or REJECTED'
      },
      default: 'PENDING'
    }
  },
  {
    timestamps: true
  }
);

// Indexes for fast lookup
claimSchema.index({ item: 1 });
claimSchema.index({ claimant: 1 });
claimSchema.index({ owner: 1 });
claimSchema.index({ status: 1 });
claimSchema.index({ item: 1, claimant: 1 });
claimSchema.index({ item: 1, status: 1 });
claimSchema.index({ claimant: 1, status: 1 });

const Claim = mongoose.model('Claim', claimSchema);

module.exports = Claim;
