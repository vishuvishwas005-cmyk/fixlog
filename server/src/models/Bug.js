import mongoose from 'mongoose';

export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];

// The schema says what a bug looks like and which values are allowed.
// trim removes extra spaces, so an owner of "   " counts as empty.
const bugSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      required: [true, 'Title is required'],
      maxlength: [120, 'Title must be 120 characters or less'],
    },
    description: {
      type: String,
      trim: true,
      required: [true, 'Description is required'],
    },
    project: {
      type: String,
      trim: true,
      required: [true, 'Project is required'],
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: {
        values: SEVERITIES,
        message: `Severity must be one of: ${SEVERITIES.join(', ')}`,
      },
    },
    owner: {
      type: String,
      trim: true,
      required: [true, 'Every bug must have an owner'],
    },
    status: {
      type: String,
      default: 'Open',
      enum: {
        values: STATUSES,
        message: `Status must be one of: ${STATUSES.join(', ')}`,
      },
    },
    cause: { type: String, trim: true, default: '' },
    fix: { type: String, trim: true, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  // Adds createdAt and updatedAt automatically.
  { timestamps: true }
);

export default mongoose.model('Bug', bugSchema);
