const Application = require('../models/Application');
const Job = require('../models/Job');
const CandidateProfile = require('../models/CandidateProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const WITHDRAWABLE_STATUSES = ['Applied', 'Under Review'];

// @desc    Submit a job application (Candidate only)
// @route   POST /api/applications/:jobId
// @access  Private (Candidate)
const applyForJob = asyncHandler(async (req, res, next) => {
  const { jobId } = req.params;
  const { coverLetter = '' } = req.body;

  const job = await Job.findById(jobId);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  if (!job.isActive) {
    return next(new AppError('This job listing is no longer accepting applications.', 400));
  }

  const profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile || !profile.resume?.filename) {
    return next(
      new AppError(
        'Please upload your PDF resume in your profile before applying for jobs.',
        400
      )
    );
  }

  const existing = await Application.findOne({
    job: job._id,
    candidate: req.user._id
  });
  if (existing) {
    return next(new AppError('You have already applied for this job.', 409));
  }

  const application = await Application.create({
    job: job._id,
    candidate: req.user._id,
    recruiter: job.recruiter,
    coverLetter: coverLetter.trim(),
    status: 'Applied',
    resumeSnapshot: {
      url: profile.resume.url,
      publicId: profile.resume.publicId,
      filename: profile.resume.filename,
      originalName: profile.resume.originalName,
      storageType: profile.resume.storageType
    },
    statusHistory: [
      {
        status: 'Applied',
        changedAt: new Date(),
        note: 'Application submitted by candidate'
      }
    ]
  });

  await application.populate({
    path: 'job',
    select: 'title location jobType',
    populate: { path: 'company', select: 'name location' }
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    data: { application }
  });
});

// @desc    Get logged-in candidate's application history
// @route   GET /api/applications/my
// @access  Private (Candidate)
const getMyApplications = asyncHandler(async (req, res) => {
  const { status = '', page = 1, limit = 10 } = req.query;
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);

  const query = { candidate: req.user._id };
  if (status && Application.STATUSES.includes(status)) {
    query.status = status;
  }

  const [total, applications] = await Promise.all([
    Application.countDocuments(query),
    Application.find(query)
      .populate({
        path: 'job',
        select: 'title location jobType experienceLevel salaryMin salaryMax currency isActive',
        populate: { path: 'company', select: 'name location logoUrl' }
      })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
  ]);

  res.status(200).json({
    success: true,
    data: {
      applications,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    }
  });
});

// @desc    Withdraw an application (Candidate owner only, while Applied or Under Review)
// @route   DELETE /api/applications/:id
// @access  Private (Candidate)
const withdrawApplication = asyncHandler(async (req, res, next) => {
  const application = await Application.findById(req.params.id);
  if (!application) {
    return next(new AppError('Application not found.', 404));
  }

  if (application.candidate.toString() !== req.user._id.toString()) {
    return next(new AppError('You are not authorized to withdraw this application.', 403));
  }

  if (!WITHDRAWABLE_STATUSES.includes(application.status)) {
    return next(
      new AppError(
        `Cannot withdraw application once it is marked as "${application.status}".`,
        400
      )
    );
  }

  await application.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Application withdrawn successfully.'
  });
});

// Helper to enrich applications with candidate profiles
const attachCandidateProfiles = async (applications) => {
  const candidateIds = applications.map((a) => a.candidate?._id || a.candidate);
  const profiles = await CandidateProfile.find({ user: { $in: candidateIds } }).lean();

  const profileMap = profiles.reduce((acc, p) => {
    acc[p.user.toString()] = p;
    return acc;
  }, {});

  return applications.map((app) => {
    const obj = typeof app.toObject === 'function' ? app.toObject() : app;
    const candId = (obj.candidate?._id || obj.candidate).toString();
    return {
      ...obj,
      candidateProfile: profileMap[candId] || null
    };
  });
};

// @desc    Get applications for a specific recruiter-owned job
// @route   GET /api/applications/job/:jobId
// @access  Private (Recruiter)
const getApplicationsForJob = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  if (job.recruiter.toString() !== req.user._id.toString()) {
    return next(
      new AppError('You are not authorized to view applications for this job.', 403)
    );
  }

  const { status = '' } = req.query;
  const query = { job: job._id };
  if (status && Application.STATUSES.includes(status)) {
    query.status = status;
  }

  const applications = await Application.find(query)
    .populate('candidate', 'name email isActive')
    .populate('job', 'title location jobType')
    .sort({ createdAt: -1 });

  const enriched = await attachCandidateProfiles(applications);

  res.status(200).json({
    success: true,
    data: {
      job,
      applications: enriched
    }
  });
});

// @desc    Get all applications across all jobs owned by the logged-in recruiter
// @route   GET /api/applications/recruiter
// @access  Private (Recruiter)
const getRecruiterApplications = asyncHandler(async (req, res) => {
  const { jobId = '', status = '', page = 1, limit = 12 } = req.query;
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50);

  const query = { recruiter: req.user._id };
  if (jobId) query.job = jobId;
  if (status && Application.STATUSES.includes(status)) query.status = status;

  const [total, applications] = await Promise.all([
    Application.countDocuments(query),
    Application.find(query)
      .populate('candidate', 'name email isActive')
      .populate('job', 'title location jobType isActive')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
  ]);

  const enriched = await attachCandidateProfiles(applications);

  res.status(200).json({
    success: true,
    data: {
      applications: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    }
  });
});

// @desc    Update application status (Recruiter owner only)
// @route   PATCH /api/applications/:id/status
// @access  Private (Recruiter)
const updateApplicationStatus = asyncHandler(async (req, res, next) => {
  const { status, note = '' } = req.body;

  if (!Application.STATUSES.includes(status)) {
    return next(
      new AppError(
        `Invalid status. Allowed values: ${Application.STATUSES.join(', ')}.`,
        400
      )
    );
  }

  const application = await Application.findById(req.params.id);
  if (!application) {
    return next(new AppError('Application not found.', 404));
  }

  if (application.recruiter.toString() !== req.user._id.toString()) {
    return next(
      new AppError('You are not authorized to update this application status.', 403)
    );
  }

  application.status = status;
  application.statusHistory.push({
    status,
    changedAt: new Date(),
    note: note.trim() || `Status updated to ${status}`
  });

  await application.save();
  await application.populate('candidate', 'name email');
  await application.populate('job', 'title location');

  res.status(200).json({
    success: true,
    message: `Application status updated to "${status}".`,
    data: { application }
  });
});

module.exports = {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  getApplicationsForJob,
  getRecruiterApplications,
  updateApplicationStatus
};
