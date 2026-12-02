const mongoose = require('mongoose');

const JOB_TYPES = ['Full-Time', 'Part-Time', 'Internship', 'Contract', 'Remote'];
const EXPERIENCE_LEVELS = ['Fresher', '0-1 Years', '1-3 Years', '3-5 Years', '5+ Years'];

const jobSchema = new mongoose.Schema(
  {
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Job title must be at least 3 characters'],
      maxlength: [120, 'Job title cannot exceed 120 characters']
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [20, 'Job description must be at least 20 characters'],
      maxlength: [5000, 'Job description cannot exceed 5000 characters']
    },
    requirements: {
      type: [String],
      default: []
    },
    responsibilities: {
      type: [String],
      default: []
    },
    skillsRequired: {
      type: [String],
      default: []
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters']
    },
    jobType: {
      type: String,
      enum: {
        values: JOB_TYPES,
        message: `Job type must be one of: ${JOB_TYPES.join(', ')}`
      },
      required: [true, 'Job type is required']
    },
    experienceLevel: {
      type: String,
      enum: {
        values: EXPERIENCE_LEVELS,
        message: `Experience level must be one of: ${EXPERIENCE_LEVELS.join(', ')}`
      },
      required: [true, 'Experience level is required']
    },
    salaryMin: {
      type: Number,
      min: [0, 'Minimum salary cannot be negative'],
      default: 0
    },
    salaryMax: {
      type: Number,
      min: [0, 'Maximum salary cannot be negative'],
      default: 0,
      validate: {
        validator: function (value) {
          if (!value || !this.salaryMin) return true;
          return value >= this.salaryMin;
        },
        message: 'Maximum salary must be greater than or equal to minimum salary'
      }
    },
    currency: {
      type: String,
      trim: true,
      default: 'USD'
    },
    openings: {
      type: Number,
      min: [1, 'Openings must be at least 1'],
      max: [500, 'Openings cannot exceed 500'],
      default: 1
    },
    applicationDeadline: {
      type: Date
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

jobSchema.index({ title: 'text', description: 'text', skillsRequired: 'text' });
jobSchema.index({ isActive: 1, jobType: 1, experienceLevel: 1 });
jobSchema.index({ location: 1 });
jobSchema.index({ recruiter: 1, createdAt: -1 });
jobSchema.index({ salaryMin: 1, salaryMax: 1 });

jobSchema.statics.JOB_TYPES = JOB_TYPES;
jobSchema.statics.EXPERIENCE_LEVELS = EXPERIENCE_LEVELS;

module.exports = mongoose.model('Job', jobSchema);
