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
    cause: {
      type: String,
      trim: true,
      default: '',
      required: [isResolved, 'Cause is required to resolve a bug'],
    },
    fix: {
      type: String,
      trim: true,
      default: '',
      required: [isResolved, 'Fix is required to resolve a bug'],
    },
    resolvedAt: { type: Date, default: null },
  },
  // Adds createdAt and updatedAt automatically.
  { timestamps: true }
);

// Mongoose sets "this" to the bug being checked.
function isResolved() {
  return this.status === 'Resolved';
}

// Runs on create and update, but only changes the date when the status changes.
// So editing a bug that is already Resolved keeps its old resolvedAt.
bugSchema.pre('save', function () {
  if (this.isModified('status')) {
    this.resolvedAt = this.status === 'Resolved' ? new Date() : null;
  }
});

export default mongoose.model('Bug', bugSchema);
