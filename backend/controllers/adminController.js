const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get platform-wide statistics for Admin dashboard
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getPlatformStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalCandidates,
    totalRecruiters,
    activeUsers,
    totalCompanies,
    totalJobs,
    activeJobs,
    totalApplications,
    statusBreakdown,
    recentUsers,
    recentJobs
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'candidate' }),
    User.countDocuments({ role: 'recruiter' }),
    User.countDocuments({ isActive: true }),
    Company.countDocuments(),
    Job.countDocuments(),
    Job.countDocuments({ isActive: true }),
    Application.countDocuments(),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.find().select('-password').sort({ createdAt: -1 }).limit(5),
    Job.find().populate('company', 'name').sort({ createdAt: -1 }).limit(5)
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalCandidates,
        totalRecruiters,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        totalCompanies,
        totalJobs,
        activeJobs,
        inactiveJobs: totalJobs - activeJobs,
        totalApplications,
        applicationsByStatus: statusBreakdown.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      },
      recentUsers,
      recentJobs
    }
  });
});

// @desc    Get all registered users (with filtering and pagination)
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = asyncHandler(async (req, res) => {
  const { search = '', role = '', isActive = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 15, 1), 50);

  const query = {};
  if (role && ['candidate', 'recruiter', 'admin'].includes(role)) {
    query.role = role;
  }
  if (isActive === 'true' || isActive === 'false') {
    query.isActive = isActive === 'true';
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    }
  });
});

// @desc    Activate or deactivate a user account
// @route   PATCH /api/admin/users/:id/status
// @access  Private (Admin)
const updateUserStatus = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.id).select('-password');
  if (!targetUser) {
    return next(new AppError('User not found.', 404));
  }

  if (targetUser._id.toString() === req.user._id.toString()) {
    return next(new AppError('Administrators cannot deactivate their own account.', 400));
  }

  if (typeof req.body.isActive === 'boolean') {
    targetUser.isActive = req.body.isActive;
  } else {
    targetUser.isActive = !targetUser.isActive;
  }

  await targetUser.save();

  res.status(200).json({
    success: true,
    message: `User account ${targetUser.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { user: targetUser }
  });
});

// @desc    Get all job listings for moderation
// @route   GET /api/admin/jobs
// @access  Private (Admin)
const getAllJobsAdmin = asyncHandler(async (req, res) => {
  const { search = '', isActive = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 15, 1), 50);

  const query = {};
  if (isActive === 'true' || isActive === 'false') {
    query.isActive = isActive === 'true';
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { location: regex }];
  }

  const [total, jobs] = await Promise.all([
    Job.countDocuments(query),
    Job.find(query)
      .populate('company', 'name location')
      .populate('recruiter', 'name email')
      .sort({ createdAt: -1 })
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

// @desc    Toggle job active status as admin
// @route   PATCH /api/admin/jobs/:id/status
// @access  Private (Admin)
const toggleJobStatusAdmin = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  if (typeof req.body.isActive === 'boolean') {
    job.isActive = req.body.isActive;
  } else {
    job.isActive = !job.isActive;
  }
  await job.save();

  res.status(200).json({
    success: true,
    message: `Job listing ${job.isActive ? 'activated' : 'deactivated'} by administrator.`,
    data: { job }
  });
});

// @desc    Remove inappropriate or fraudulent job listing
// @route   DELETE /api/admin/jobs/:id
// @access  Private (Admin)
const deleteJobAdmin = asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return next(new AppError('Job listing not found.', 404));
  }

  await Promise.all([
    Application.deleteMany({ job: job._id }),
    SavedJob.deleteMany({ job: job._id }),
    job.deleteOne()
  ]);

  res.status(200).json({
    success: true,
    message: 'Job listing removed by administrator.'
  });
});

module.exports = {
  getPlatformStats,
  getAllUsers,
  updateUserStatus,
  getAllJobsAdmin,
  toggleJobStatusAdmin,
  deleteJobAdmin
};
