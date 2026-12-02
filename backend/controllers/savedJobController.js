const SavedJob = require('../models/SavedJob');
const Job = require('../models/Job');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get logged-in candidate's saved jobs
// @route   GET /api/saved-jobs
// @access  Private (Candidate)
const getSavedJobs = asyncHandler(async (req, res) => {
  const savedJobs = await SavedJob.find({ candidate: req.user._id })
    .populate({
      path: 'job',
      populate: { path: 'company', select: 'name industry location logoUrl size' }
    })
    .sort({ createdAt: -1 });

  // Filter out any null references if a job was deleted
  const validSavedJobs = savedJobs.filter((item) => item.job !== null);

  res.status(200).json({
    success: true,
    data: { savedJobs: validSavedJobs }
  });
});

// @desc    Save / bookmark a job
// @route   POST /api/saved-jobs/:jobId
// @access  Private (Candidate)
const saveJob = asyncHandler(async (req, res, next) => {
  const { jobId } = req.params;

  const job = await Job.findById(jobId);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  const existing = await SavedJob.findOne({
    candidate: req.user._id,
    job: job._id
  });

  if (existing) {
    return res.status(200).json({
      success: true,
      message: 'Job is already in your saved list.',
      data: { savedJob: existing }
    });
  }

  const savedJob = await SavedJob.create({
    candidate: req.user._id,
    job: job._id
  });

  res.status(201).json({
    success: true,
    message: 'Job saved to bookmarks.',
    data: { savedJob }
  });
});

// @desc    Remove a job from bookmarks
// @route   DELETE /api/saved-jobs/:jobId
// @access  Private (Candidate)
const unsaveJob = asyncHandler(async (req, res, next) => {
  const { jobId } = req.params;

  const deleted = await SavedJob.findOneAndDelete({
    candidate: req.user._id,
    job: jobId
  });

  if (!deleted) {
    return next(new AppError('Saved job not found.', 404));
  }

  res.status(200).json({
    success: true,
    message: 'Job removed from saved bookmarks.'
  });
});

module.exports = {
  getSavedJobs,
  saveJob,
  unsaveJob
};
