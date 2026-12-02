const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    institution: {
      type: String,
      required: [true, 'Institution name is required'],
      trim: true,
      maxlength: [120, 'Institution name cannot exceed 120 characters']
    },
    degree: {
      type: String,
      required: [true, 'Degree is required'],
      trim: true,
      maxlength: [100, 'Degree cannot exceed 100 characters']
    },
    fieldOfStudy: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Field of study cannot exceed 100 characters']
    },
    startYear: {
      type: Number,
      min: [1960, 'Start year is invalid'],
      max: [2035, 'Start year is invalid']
    },
    endYear: {
      type: Number,
      min: [1960, 'End year is invalid'],
      max: [2035, 'End year is invalid']
    },
    grade: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Grade cannot exceed 30 characters']
    }
  },
  { _id: true }
);

const resumeSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    filename: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    storageType: {
      type: String,
      enum: ['local', 'cloudinary', ''],
      default: ''
    },
    uploadedAt: { type: Date }
  },
  { _id: false }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    headline: {
      type: String,
      trim: true,
      default: '',
      maxlength: [140, 'Headline cannot exceed 140 characters']
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [25, 'Phone number cannot exceed 25 characters']
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Location cannot exceed 100 characters']
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1500, 'Bio cannot exceed 1500 characters']
    },
    experienceYears: {
      type: Number,
      min: [0, 'Experience years cannot be negative'],
      max: [50, 'Experience years cannot exceed 50'],
      default: 0
    },
    skills: {
      type: [String],
      default: []
    },
    education: {
      type: [educationSchema],
      default: []
    },
    resume: {
      type: resumeSchema,
      default: () => ({})
    },
    portfolioUrl: {
      type: String,
      trim: true,
      default: ''
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: ''
    },
    githubUrl: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

candidateProfileSchema.index({ skills: 1 });
candidateProfileSchema.index({ location: 1 });

module.exports = mongoose.model('CandidateProfile', candidateProfileSchema);
