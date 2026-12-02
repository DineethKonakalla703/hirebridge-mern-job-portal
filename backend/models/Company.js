const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [120, 'Company name cannot exceed 120 characters']
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
      maxlength: [80, 'Industry cannot exceed 80 characters']
    },
    location: {
      type: String,
      required: [true, 'Company location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters']
    },
    website: {
      type: String,
      trim: true,
      default: ''
    },
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
      default: '11-50'
    },
    description: {
      type: String,
      required: [true, 'Company description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    logoUrl: {
      type: String,
      trim: true,
      default: ''
    },
    foundedYear: {
      type: Number,
      min: [1850, 'Founded year is invalid'],
      max: [2030, 'Founded year is invalid']
    }
  },
  {
    timestamps: true
  }
);

companySchema.index({ name: 1 });

module.exports = mongoose.model('Company', companySchema);
