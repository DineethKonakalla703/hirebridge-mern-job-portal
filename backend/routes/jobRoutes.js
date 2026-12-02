const express = require('express');
const { body } = require('express-validator');
const {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  toggleJobStatus,
  deleteJob,
  getRecruiterJobs,
  getRecruiterStats
} = require('../controllers/jobController');
const Job = require('../models/Job');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const jobValidation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Job title must be 3-120 characters.'),
  body('description')
    .trim()
    .isLength({ min: 20, max: 5000 })
    .withMessage('Job description must be at least 20 characters.'),
  body('location').trim().notEmpty().withMessage('Job location is required.'),
  body('jobType')
    .isIn(Job.JOB_TYPES)
    .withMessage(`Job type must be one of: ${Job.JOB_TYPES.join(', ')}.`),
  body('experienceLevel')
    .isIn(Job.EXPERIENCE_LEVELS)
    .withMessage(`Experience level must be one of: ${Job.EXPERIENCE_LEVELS.join(', ')}.`),
  body('salaryMin')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum salary must be a positive number.'),
  body('salaryMax')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum salary must be a positive number.'),
  body('openings')
    .optional()
    .isInt({ min: 1, max: 500 })
    .withMessage('Openings must be between 1 and 500.')
];

router.get('/', getJobs);
router.get('/recruiter/my', protect, authorizeRoles('recruiter'), getRecruiterJobs);
router.get('/recruiter/stats', protect, authorizeRoles('recruiter'), getRecruiterStats);
router.get('/:id', getJobById);

router.post('/', protect, authorizeRoles('recruiter'), jobValidation, validateRequest, createJob);

router.put(
  '/:id',
  protect,
  authorizeRoles('recruiter'),
  [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 3, max: 120 })
      .withMessage('Job title must be 3-120 characters.'),
    body('description')
      .optional()
      .trim()
      .isLength({ min: 20, max: 5000 })
      .withMessage('Job description must be at least 20 characters.'),
    body('jobType').optional().isIn(Job.JOB_TYPES).withMessage('Invalid job type.'),
    body('experienceLevel')
      .optional()
      .isIn(Job.EXPERIENCE_LEVELS)
      .withMessage('Invalid experience level.')
  ],
  validateRequest,
  updateJob
);

router.patch('/:id/status', protect, authorizeRoles('recruiter'), toggleJobStatus);
router.delete('/:id', protect, authorizeRoles('recruiter'), deleteJob);

module.exports = router;
