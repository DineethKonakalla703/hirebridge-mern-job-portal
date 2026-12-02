const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formattedErrors = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg
    }));
    return next(new AppError(formattedErrors[0].message, 400, formattedErrors));
  }
  next();
};

module.exports = { validateRequest };
