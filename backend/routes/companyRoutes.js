const express = require('express');
const { body } = require('express-validator');
const {
  getCompanies,
  getMyCompany,
  upsertMyCompany,
  getCompanyById
} = require('../controllers/companyController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', getCompanies);
router.get('/my', protect, authorizeRoles('recruiter'), getMyCompany);

router.put(
  '/my',
  protect,
  authorizeRoles('recruiter'),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Company name must be 2-120 characters.'),
    body('industry').trim().notEmpty().withMessage('Industry is required.'),
    body('location').trim().notEmpty().withMessage('Company location is required.'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Company description must be 10-2000 characters.'),
    body('size')
      .optional()
      .isIn(['1-10', '11-50', '51-200', '201-500', '500+'])
      .withMessage('Invalid company size.')
  ],
  validateRequest,
  upsertMyCompany
);

router.get('/:id', getCompanyById);

module.exports = router;
