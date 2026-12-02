const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const AppError = require('./AppError');

const LOCAL_RESUMES_DIR = path.resolve(__dirname, '..', 'uploads', 'resumes');

const ensureLocalDir = () => {
  if (!fs.existsSync(LOCAL_RESUMES_DIR)) {
    fs.mkdirSync(LOCAL_RESUMES_DIR, { recursive: true });
  }
};

const isPdfBuffer = (buffer) => {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
};

const uploadResumeFile = async (file, userId) => {
  if (!file || !file.buffer) {
    throw new AppError('Resume file is required', 400);
  }

  if (!isPdfBuffer(file.buffer)) {
    throw new AppError('Invalid PDF file content. Please upload a valid PDF document.', 400);
  }

  const uniqueSuffix = `${userId}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  if (isCloudinaryConfigured()) {
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'hirebridge/resumes',
          public_id: uniqueSuffix,
          resource_type: 'raw',
          type: 'authenticated',
          format: 'pdf'
        },
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    return {
      storageType: 'cloudinary',
      publicId: uploadResult.public_id,
      filename: `${uniqueSuffix}.pdf`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: uploadResult.secure_url,
      uploadedAt: new Date()
    };
  }

  ensureLocalDir();
  const safeFilename = `${uniqueSuffix}.pdf`;
  const destination = path.join(LOCAL_RESUMES_DIR, safeFilename);
  await fs.promises.writeFile(destination, file.buffer);

  return {
    storageType: 'local',
    publicId: safeFilename,
    filename: safeFilename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    url: `/api/candidates/resume/${userId}`,
    uploadedAt: new Date()
  };
};

const deleteResumeFile = async (resume) => {
  if (!resume || !resume.filename) return;
  try {
    if (resume.storageType === 'cloudinary' && resume.publicId && isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(resume.publicId, {
        resource_type: 'raw',
        type: 'authenticated'
      });
    } else if (resume.storageType === 'local') {
      const targetPath = path.resolve(LOCAL_RESUMES_DIR, path.basename(resume.filename));
      if (targetPath.startsWith(LOCAL_RESUMES_DIR) && fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
      }
    }
  } catch (err) {
    console.warn('Could not clean up previous resume:', err.message);
  }
};

const getLocalResumePath = (filename) => {
  if (!filename) return null;
  const safeName = path.basename(filename);
  const fullPath = path.resolve(LOCAL_RESUMES_DIR, safeName);
  if (!fullPath.startsWith(LOCAL_RESUMES_DIR)) {
    return null;
  }
  return fullPath;
};

const getSignedCloudinaryUrl = (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return null;
  return cloudinary.url(publicId, {
    resource_type: 'raw',
    type: 'authenticated',
    sign_url: true,
    expires_at: Math.floor(Date.now() / 1000) + 300
  });
};

module.exports = {
  LOCAL_RESUMES_DIR,
  isPdfBuffer,
  uploadResumeFile,
  deleteResumeFile,
  getLocalResumePath,
  getSignedCloudinaryUrl
};
