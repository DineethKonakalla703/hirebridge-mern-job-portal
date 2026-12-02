const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const parseStringArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value)
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
};

// @desc    Get all active jobs with search, filtering, and pagination
// @route   GET /api/jobs
// @access  Public
const getJobs = asyncHandler(async (req, res) => {
  const {
    search = '',
    location = '',
    jobType = '',
    experienceLevel = '',
    minSalary = '',
    maxSalary = '',
    companyId = '',
    sort = 'newest',
    page = 1,
    limit = 9
  } = req.query;

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 50);

  const query = { isActive: true };

  if (location.trim()) {
    query.location = { $regex: location.trim(), $options: 'i' };
  }

  if (jobType.trim()) {
    query.jobType = jobType.trim();
  }

  if (experienceLevel.trim()) {
    query.experienceLevel = experienceLevel.trim();
  }

  if (companyId.trim()) {
    query.company = companyId.trim();
  }

  if (minSalary !== '' && !Number.isNaN(Number(minSalary))) {
    query.salaryMax = { $gte: Number(minSalary) };
  }

  if (maxSalary !== '' && !Number.isNaN(Number(maxSalary))) {
    query.salaryMin = { ...(query.salaryMin || {}), $lte: Number(maxSalary) };
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    const matchingCompanies = await Company.find({ name: regex }).select('_id');
    const matchingCompanyIds = matchingCompanies.map((c) => c._id);

    query.$or = [
      { title: regex },
      { skillsRequired: regex },
      { description: regex },
      ...(matchingCompanyIds.length > 0 ? [{ company: { $in: matchingCompanyIds } }] : [])
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    salary_high: { salaryMax: -1, createdAt: -1 },
    salary_low: { salaryMin: 1, createdAt: -1 }
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const [total, jobs] = await Promise.all([
    Job.countDocuments(query),
    Job.find(query)
      .populate('company', 'name industry location logoUrl size')
      .sort(sortOrder)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
  ]);

  res.status(200).json({
    success: true,
    data: {
      jobs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    }
  });
});

// @desc    Get single job details by ID
// @route   GET /api/jobs/:id
// @access  Public
const getJobById = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.id)
    .populate('company', 'name industry location website size description logoUrl foundedYear')
    .populate('recruiter', 'name email');

  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  const applicantCount = await Application.countDocuments({ job: job._id });

  res.status(200).json({
    success: true,
    data: {
      job,
      applicantCount
    }
  });
});

// @desc    Create a new job listing
// @route   POST /api/jobs
// @access  Private (Recruiter)
const createJob = asyncHandler(async (req, res, next) => {
  const company = await Company.findOne({ recruiter: req.user._id });
  if (!company) {
    return next(
      new AppError(
        'Please complete your company profile before posting a job.',
        400
      )
    );
  }

  const {
    title,
    description,
    requirements,
    responsibilities,
    skillsRequired,
    location,
    jobType,
    experienceLevel,
    salaryMin = 0,
    salaryMax = 0,
    currency = 'USD',
    openings = 1,
    applicationDeadline
  } = req.body;

  const minSal = Number(salaryMin) || 0;
  const maxSal = Number(salaryMax) || 0;
  if (maxSal > 0 && minSal > maxSal) {
    return next(new AppError('Maximum salary must be greater than or equal to minimum salary.', 400));
  }

  const job = await Job.create({
    recruiter: req.user._id,
    company: company._id,
    title,
    description,
    requirements: parseStringArray(requirements),
    responsibilities: parseStringArray(responsibilities),
    skillsRequired: parseStringArray(skillsRequired),
    location,
    jobType,
    experienceLevel,
    salaryMin: minSal,
    salaryMax: maxSal,
    currency,
    openings: Number(openings) || 1,
    applicationDeadline: applicationDeadline || undefined
  });

  await job.populate('company', 'name industry location logoUrl size');

  res.status(201).json({
    success: true,
    message: 'Job posted successfully.',
    data: { job }
  });
});

// @desc    Update an existing job listing (owner recruiter only)
// @route   PUT /api/jobs/:id
// @access  Private (Recruiter)
const updateJob = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  if (job.recruiter.toString() !== req.user._id.toString()) {
    return next(new AppError('You are not authorized to update this job posting.', 403));
  }

  const {
    title,
    description,
    requirements,
    responsibilities,
    skillsRequired,
    location,
    jobType,
    experienceLevel,
    salaryMin,
    salaryMax,
    currency,
    openings,
    applicationDeadline,
    isActive
  } = req.body;

  const nextMin = salaryMin !== undefined ? Number(salaryMin) || 0 : job.salaryMin;
  const nextMax = salaryMax !== undefined ? Number(salaryMax) || 0 : job.salaryMax;
  if (nextMax > 0 && nextMin > nextMax) {
    return next(new AppError('Maximum salary must be greater than or equal to minimum salary.', 400));
  }

  if (title !== undefined) job.title = title;
  if (description !== undefined) job.description = description;
  if (requirements !== undefined) job.requirements = parseStringArray(requirements);
  if (responsibilities !== undefined) job.responsibilities = parseStringArray(responsibilities);
  if (skillsRequired !== undefined) job.skillsRequired = parseStringArray(skillsRequired);
  if (location !== undefined) job.location = location;
  if (jobType !== undefined) job.jobType = jobType;
  if (experienceLevel !== undefined) job.experienceLevel = experienceLevel;
  job.salaryMin = nextMin;
  job.salaryMax = nextMax;
  if (currency !== undefined) job.currency = currency;
  if (openings !== undefined) job.openings = Number(openings) || 1;
  if (applicationDeadline !== undefined) {
    job.applicationDeadline = applicationDeadline || undefined;
  }
  if (isActive !== undefined) job.isActive = Boolean(isActive);

  await job.save();
  await job.populate('company', 'name industry location logoUrl size');

  res.status(200).json({
    success: true,
    message: 'Job listing updated successfully.',
    data: { job }
  });
});

// @desc    Activate or deactivate a job listing (owner recruiter only)
// @route   PATCH /api/jobs/:id/status
// @access  Private (Recruiter)
const toggleJobStatus = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  if (job.recruiter.toString() !== req.user._id.toString()) {
    return next(new AppError('You are not authorized to modify this job listing.', 403));
  }

  if (typeof req.body.isActive === 'boolean') {
    job.isActive = req.body.isActive;
  } else {
    job.isActive = !job.isActive;
  }

  await job.save();

  res.status(200).json({
    success: true,
    message: `Job listing ${job.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { job }
  });
});

// @desc    Delete a job listing (owner recruiter only)
// @route   DELETE /api/jobs/:id
// @access  Private (Recruiter)
const deleteJob = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  if (job.recruiter.toString() !== req.user._id.toString()) {
    return next(new AppError('You are not authorized to delete this job listing.', 403));
  }

  await Promise.all([
    Application.deleteMany({ job: job._id }),
    SavedJob.deleteMany({ job: job._id }),
    job.deleteOne()
  ]);

  res.status(200).json({
    success: true,
    message: 'Job listing and associated applications deleted successfully.'
  });
});

// @desc    Get all jobs posted by logged-in recruiter
// @route   GET /api/jobs/recruiter/my
// @access  Private (Recruiter)
const getRecruiterJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id })
    .populate('company', 'name location logoUrl')
    .sort({ createdAt: -1 })
    .lean();

  const jobIds = jobs.map((j) => j._id);
  const applicationCounts = await Application.aggregate([
    { $match: { job: { $in: jobIds } } },
    { $group: { _id: '$job', count: { $sum: 1 } } }
  ]);

  const countMap = applicationCounts.reduce((acc, item) => {
    acc[item._id.toString()] = item.count;
    return acc;
  }, {});

  const jobsWithCounts = jobs.map((job) => ({
    ...job,
    applicantCount: countMap[job._id.toString()] || 0
  }));

  res.status(200).json({
    success: true,
    data: { jobs: jobsWithCounts }
  });
});

// @desc    Get recruiter dashboard statistics
// @route   GET /api/jobs/recruiter/stats
// @access  Private (Recruiter)
const getRecruiterStats = asyncHandler(async (req, res) => {
  const [jobs, applications, company] = await Promise.all([
    Job.find({ recruiter: req.user._id }).select('_id title isActive createdAt'),
    Application.find({ recruiter: req.user._id })
      .populate('candidate', 'name email')
      .populate('job', 'title')
      .sort({ createdAt: -1 }),
    Company.findOne({ recruiter: req.user._id })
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
      hasCompanyProfile: Boolean(company),
      companyName: company?.name || '',
      stats: {
        totalJobs: jobs.length,
        activeJobs: jobs.filter((j) => j.isActive).length,
        inactiveJobs: jobs.filter((j) => !j.isActive).length,
        totalApplications: applications.length,
        shortlistedCount: statusCounts.Shortlisted,
        selectedCount: statusCounts.Selected,
        statusCounts
      },
      recentApplications: applications.slice(0, 6)
    }
  });
});

module.exports = {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  toggleJobStatus,
  deleteJob,
  getRecruiterJobs,
  getRecruiterStats
};
