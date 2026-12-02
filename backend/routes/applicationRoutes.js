const express = require('express');
const { body } = require('express-validator');
const {
  applyForJob,
  getMyApplications,
  withdrawApplication,
  getApplicationsForJob,
  getRecruiterApplications,
  updateApplicationStatus
} = require('../controllers/applicationController');
const Application = require('../models/Application');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/my', protect, authorizeRoles('candidate'), getMyApplications);
router.get('/recruiter', protect, authorizeRoles('recruiter'), getRecruiterApplications);
router.get('/job/:jobId', protect, authorizeRoles('recruiter'), getApplicationsForJob);

router.post(
  '/:jobId',
  protect,
  authorizeRoles('candidate'),
  [
    body('coverLetter')
      .optional()
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Cover letter cannot exceed 2000 characters.')
  ],
  validateRequest,
  applyForJob
);

router.patch(
  '/:id/status',
  protect,
  authorizeRoles('recruiter'),
  [
    body('status')
      .isIn(Application.STATUSES)
      .withMessage(`Status must be one of: ${Application.STATUSES.join(', ')}.`),
    body('note').optional().trim().isLength({ max: 500 }).withMessage('Note is too long.')
  ],
  validateRequest,
  updateApplicationStatus
);

router.delete('/:id', protect, authorizeRoles('candidate'), withdrawApplication);

module.exports = router;
