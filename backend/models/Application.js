const mongoose = require('mongoose');

const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Rejected',
  'Selected'
];

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`
      },
      default: 'Applied'
    },
    coverLetter: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Cover letter cannot exceed 2000 characters']
    },
    resumeSnapshot: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      storageType: { type: String, default: '' }
    },
    statusHistory: {
      type: [
        {
          status: {
            type: String,
            enum: APPLICATION_STATUSES,
            required: true
          },
          changedAt: {
            type: Date,
            default: Date.now
          },
          note: {
            type: String,
            trim: true,
            default: ''
          }
        }
      ],
      default: []
    }
  },
  {
    timestamps: true
  }
);

// Unique compound index prevents duplicate applications for the same job by the same candidate
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });
applicationSchema.index({ candidate: 1, createdAt: -1 });
applicationSchema.index({ recruiter: 1, status: 1, createdAt: -1 });

applicationSchema.statics.STATUSES = APPLICATION_STATUSES;

module.exports = mongoose.model('Application', applicationSchema);
