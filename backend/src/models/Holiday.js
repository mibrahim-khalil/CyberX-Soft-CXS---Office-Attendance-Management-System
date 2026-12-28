import mongoose from 'mongoose';

const holidaySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Holiday title is required'],
      trim: true,
    },
    dateOnly: {
      type: String,
      required: [true, 'Date (YYYY-MM-DD) is required'],
      unique: true,
      trim: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Please provide date in YYYY-MM-DD format'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

const Holiday = mongoose.models.Holiday || mongoose.model('Holiday', holidaySchema);
export default Holiday;