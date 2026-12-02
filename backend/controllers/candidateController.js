const fs = require('fs');
const CandidateProfile = require('../models/CandidateProfile');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  uploadResumeFile,
  deleteResumeFile,
  getLocalResumePath,
  getSignedCloudinaryUrl
} = require('../utils/resumeStorage');

const calculateProfileCompleteness = (profile, user) => {
  const checks = [
    Boolean(user?.name),
    Boolean(profile?.headline),
    Boolean(profile?.phone),
    Boolean(profile?.location),
    Boolean(profile?.bio),
    Array.isArray(profile?.skills) && profile.skills.length > 0,
    Array.isArray(profile?.education) && profile.education.length > 0,
    Boolean(profile?.resume?.filename)
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

// @desc    Get logged-in candidate profile
// @route   GET /api/candidates/profile
// @access  Private (Candidate)
const getProfile = asyncHandler(async (req, res) => {
  let profile = await CandidateProfile.findOne({ user: req.user._id }).populate(
    'user',
    'name email role'
  );

  if (!profile) {
    profile = await CandidateProfile.create({ user: req.user._id });
    profile = await profile.populate('user', 'name email role');
  }

  res.status(200).json({
    success: true,
    data: {
      profile,
      completeness: calculateProfileCompleteness(profile, req.user)
    }
  });
});

// @desc    Update logged-in candidate profile
// @route   PUT /api/candidates/profile
// @access  Private (Candidate)
const updateProfile = asyncHandler(async (req, res) => {
  const {
    name,
    headline,
    phone,
    location,
    bio,
    experienceYears,
    skills,
    education,
    portfolioUrl,
    linkedinUrl,
    githubUrl
  } = req.body;

  if (name && name.trim().length >= 2) {
    await User.findByIdAndUpdate(req.user._id, { name: name.trim() });
  }

  let profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ user: req.user._id });
  }

  if (headline !== undefined) profile.headline = headline;
  if (phone !== undefined) profile.phone = phone;
  if (location !== undefined) profile.location = location;
  if (bio !== undefined) profile.bio = bio;
  if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears) || 0;
  if (skills !== undefined) {
    profile.skills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }
  if (education !== undefined) profile.education = education;
  if (portfolioUrl !== undefined) profile.portfolioUrl = portfolioUrl;
  if (linkedinUrl !== undefined) profile.linkedinUrl = linkedinUrl;
  if (githubUrl !== undefined) profile.githubUrl = githubUrl;

  await profile.save();
  await profile.populate('user', 'name email role');

  res.status(200).json({
    success: true,
    message: 'Candidate profile updated successfully.',
    data: {
      profile,
      completeness: calculateProfileCompleteness(profile, profile.user)
    }
  });
});

// @desc    Upload or replace candidate PDF resume
// @route   POST /api/candidates/resume
// @access  Private (Candidate)
const uploadCandidateResume = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please select a PDF file to upload.', 400));
  }

  let profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ user: req.user._id });
  }

  const oldResume = profile.resume?.filename ? { ...profile.resume.toObject() } : null;
  const uploadedResume = await uploadResumeFile(req.file, req.user._id.toString());

  profile.resume = uploadedResume;
  await profile.save();

  if (oldResume) {
    await deleteResumeFile(oldResume);
  }

  res.status(200).json({
    success: true,
    message: 'Resume uploaded successfully.',
    data: {
      resume: profile.resume
    }
  });
});

// @desc    Delete candidate resume
// @route   DELETE /api/candidates/resume
// @access  Private (Candidate)
const deleteCandidateResume = asyncHandler(async (req, res, next) => {
  const profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile || !profile.resume?.filename) {
    return next(new AppError('No resume found to delete.', 404));
  }

  await deleteResumeFile(profile.resume);
  profile.resume = {
    url: '',
    publicId: '',
    filename: '',
    originalName: '',
    mimeType: '',
    size: 0,
    storageType: ''
  };
  await profile.save();

  res.status(200).json({
    success: true,
    message: 'Resume deleted successfully.'
  });
});

// @desc    Download/view candidate resume with strict role & ownership checks
// @route   GET /api/candidates/resume/:candidateId
// @access  Private (Owner Candidate, Recruiter with application from candidate, Admin)
const downloadCandidateResume = asyncHandler(async (req, res, next) => {
  const { candidateId } = req.params;

  if (req.user.role === 'candidate') {
    if (req.user._id.toString() !== candidateId) {
      return next(new AppError('You are not authorized to access another candidate resume.', 403));
    }
  } else if (req.user.role === 'recruiter') {
    const hasApplied = await Application.exists({
      candidate: candidateId,
      recruiter: req.user._id
    });
    if (!hasApplied) {
      return next(
        new AppError(
          'Access denied. You can only view resumes of candidates who applied to your jobs.',
          403
        )
      );
    }
  }

  const profile = await CandidateProfile.findOne({ user: candidateId });
  if (!profile || !profile.resume?.filename) {
    return next(new AppError('Resume not found for this candidate.', 404));
  }

  const { resume } = profile;

  if (resume.storageType === 'cloudinary' && resume.publicId) {
    const signedUrl = getSignedCloudinaryUrl(resume.publicId);
    if (!signedUrl) {
      return next(new AppError('Cloud resume storage is not configured.', 500));
    }
    return res.redirect(signedUrl);
  }

  const filePath = getLocalResumePath(resume.filename);
  if (!filePath || !fs.existsSync(filePath)) {
    return next(new AppError('Resume file is missing from storage.', 404));
  }

  const downloadName = (resume.originalName || 'resume.pdf').replace(/["\r\n]/g, '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
  return res.sendFile(filePath);
});

// @desc    Get candidate dashboard stats and recent activity
// @route   GET /api/candidates/dashboard
// @access  Private (Candidate)
const getCandidateDashboard = asyncHandler(async (req, res) => {
  const [applications, savedCount, profile] = await Promise.all([
    Application.find({ candidate: req.user._id })
      .populate({
        path: 'job',
        select: 'title location jobType salaryMin salaryMax currency isActive',
        populate: { path: 'company', select: 'name location logoUrl' }
      })
      .sort({ createdAt: -1 }),
    SavedJob.countDocuments({ candidate: req.user._id }),
    CandidateProfile.findOne({ user: req.user._id })
  ]);

  const statusCounts = {
    Applied: 0,
    'Under Review': 0,
    Shortlisted: 0,
    Rejected: 0,
    Selected: 0
  };

  applications.forEach((app) => {
    if (Object.prototype.hasOwnProperty.call(statusCounts, app.status)) {
      statusCounts[app.status] += 1;
    }
  });

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalApplications: applications.length,
        savedJobs: savedCount,
        shortlisted: statusCounts.Shortlisted,
        selected: statusCounts.Selected,
        profileCompleteness: calculateProfileCompleteness(profile, req.user),
        hasResume: Boolean(profile?.resume?.filename),
        statusCounts
      },
      recentApplications: applications.slice(0, 5)
    }
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadCandidateResume,
  deleteCandidateResume,
  downloadCandidateResume,
  getCandidateDashboard
};
