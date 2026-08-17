const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Item title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters long'],
      maxlength: [100, 'Title cannot exceed 100 characters']
    },
    description: {
      type: String,
      required: [true, 'Item description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters long'],
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    type: {
      type: String,
      required: [true, 'Item type is required'],
      enum: {
        values: ['LOST', 'FOUND'],
        message: 'Type must be either LOST or FOUND'
      }
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now
    },
    images: [
      {
        type: String,
        trim: true
      }
    ],
    status: {
      type: String,
      required: true,
      enum: {
        values: ['ACTIVE', 'RESOLVED', 'CLAIMED'],
        message: 'Status must be ACTIVE, RESOLVED, or CLAIMED'
      },
      default: 'ACTIVE'
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required']
    }
  },
  {
    timestamps: true
  }
);

// Indexes for fast searching, filtering, and user queries
itemSchema.index({ type: 1 });
itemSchema.index({ category: 1 });
itemSchema.index({ status: 1 });
itemSchema.index({ user: 1 });
itemSchema.index({ type: 1, status: 1, category: 1 });
itemSchema.index({ title: 'text', description: 'text', location: 'text' });

const Item = mongoose.model('Item', itemSchema);

module.exports = Item;
