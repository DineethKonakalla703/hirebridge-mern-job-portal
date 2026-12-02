const multer = require('multer');
const path = require('path');
const AppError = require('../utils/AppError');

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const pdfFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = ext === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    return cb(new AppError('Only PDF files (.pdf) are allowed for resume uploads.', 400), false);
  }

  cb(null, true);
};

const uploadResume = multer({
  storage,
  limits: {
    fileSize: MAX_RESUME_SIZE_BYTES,
    files: 1
  },
  fileFilter: pdfFileFilter
});

module.exports = {
  uploadResume,
  MAX_RESUME_SIZE_BYTES
};
