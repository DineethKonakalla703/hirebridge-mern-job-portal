const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt
});

// @desc    Register a new candidate or recruiter
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role = 'candidate' } = req.body;

  if (!['candidate', 'recruiter'].includes(role)) {
    return next(
      new AppError('Public registration is only available for candidate or recruiter roles.', 400)
    );
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    name,
    email,
    password,
    role
  });

  if (user.role === 'candidate') {
    await CandidateProfile.create({ user: user._id });
  }

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    data: {
      token,
      user: sanitizeUser(user)
    }
  });
});

// @desc    Login user and return JWT
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account is deactivated. Please contact an administrator.', 403));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = generateToken(user);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: sanitizeUser(user)
    }
  });
});

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  let company = null;

  if (req.user.role === 'candidate') {
    profile = await CandidateProfile.findOne({ user: req.user._id });
  } else if (req.user.role === 'recruiter') {
    company = await Company.findOne({ recruiter: req.user._id });
  }

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
      profile,
      company
    }
  });
});

// @desc    Update current user's password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new AppError('Current password is incorrect.', 400));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.'
  });
});

module.exports = {
  register,
  login,
  getMe,
  changePassword
};
