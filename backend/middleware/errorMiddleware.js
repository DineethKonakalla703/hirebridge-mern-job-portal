const multer = require('multer');
const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Resume file size must not exceed 5 MB.';
    } else {
      message = err.message;
    }
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier provided for ${err.path}`;
  }

  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'resource';
    if (err.keyValue && err.keyValue.job && err.keyValue.candidate) {
      message = 'You have already applied or saved this job.';
    } else {
      message = `Duplicate value for ${duplicateFields}.`;
    }
  }

  if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors).map((val) => ({
      field: val.path,
      message: val.message
    }));
    message = details[0]?.message || 'Validation failed';
    errors = details;
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token expired. Please log in again.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(process.env.NODE_ENV === 'development' && statusCode === 500 ? { stack: err.stack } : {})
  });
};

module.exports = {
  notFound,
  errorHandler
};
