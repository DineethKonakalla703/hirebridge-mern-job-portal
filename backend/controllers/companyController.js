const Company = require('../models/Company');
const Job = require('../models/Job');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    List all companies
// @route   GET /api/companies
// @access  Public
const getCompanies = asyncHandler(async (req, res) => {
  const companies = await Company.find().sort({ name: 1 });
  res.status(200).json({
    success: true,
    data: { companies }
  });
});

// @desc    Get logged-in recruiter's company profile
// @route   GET /api/companies/my
// @access  Private (Recruiter)
const getMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiter: req.user._id });
  res.status(200).json({
    success: true,
    data: { company }
  });
});

// @desc    Create or update logged-in recruiter's company profile
// @route   PUT /api/companies/my
// @access  Private (Recruiter)
const upsertMyCompany = asyncHandler(async (req, res) => {
  const { name, industry, location, website, size, description, logoUrl, foundedYear } = req.body;

  let company = await Company.findOne({ recruiter: req.user._id });

  if (!company) {
    company = await Company.create({
      recruiter: req.user._id,
      name,
      industry,
      location,
      website,
      size,
      description,
      logoUrl,
      foundedYear: foundedYear ? Number(foundedYear) : undefined
    });
  } else {
    company.name = name;
    company.industry = industry;
    company.location = location;
    company.website = website ?? company.website;
    company.size = size ?? company.size;
    company.description = description;
    company.logoUrl = logoUrl ?? company.logoUrl;
    company.foundedYear = foundedYear ? Number(foundedYear) : company.foundedYear;
    await company.save();
  }

  res.status(200).json({
    success: true,
    message: 'Company profile saved successfully.',
    data: { company }
  });
});

// @desc    Get single company by ID with active jobs
// @route   GET /api/companies/:id
// @access  Public
const getCompanyById = asyncHandler(async (req, res, next) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    return next(new AppError('Company not found.', 404));
  }

  const activeJobs = await Job.find({ company: company._id, isActive: true }).sort({
    createdAt: -1
  });

  res.status(200).json({
    success: true,
    data: { company, activeJobs }
  });
});

module.exports = {
  getCompanies,
  getMyCompany,
  upsertMyCompany,
  getCompanyById
};
