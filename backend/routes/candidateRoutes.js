const express = require('express');
const { body } = require('express-validator');
const {
  getProfile,
  updateProfile,
  uploadCandidateResume,
  deleteCandidateResume,
  downloadCandidateResume,
  getCandidateDashboard
} = require('../controllers/candidateController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/dashboard', protect, authorizeRoles('candidate'), getCandidateDashboard);

router.get('/profile', protect, authorizeRoles('candidate'), getProfile);

router.put(
  '/profile',
  protect,
  authorizeRoles('candidate'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be 2-80 characters.'),
    body('experienceYears')
      .optional()
      .isFloat({ min: 0, max: 50 })
      .withMessage('Experience years must be between 0 and 50.'),
    body('headline')
      .optional()
      .trim()
      .isLength({ max: 140 })
      .withMessage('Headline cannot exceed 140 characters.'),
    body('bio')
      .optional()
      .trim()
      .isLength({ max: 1500 })
      .withMessage('Bio cannot exceed 1500 characters.')
  ],
  validateRequest,
  updateProfile
);

router.post(
  '/resume',
  protect,
  authorizeRoles('candidate'),
  uploadResume.single('resume'),
  uploadCandidateResume
);

router.delete('/resume', protect, authorizeRoles('candidate'), deleteCandidateResume);

router.get(
  '/resume/:candidateId',
  protect,
  authorizeRoles('candidate', 'recruiter', 'admin'),
  downloadCandidateResume
);

module.exports = router;
