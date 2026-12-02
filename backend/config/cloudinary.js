const { v2: cloudinary } = require('cloudinary');
const env = require('./env');

const isCloudinaryConfigured = () =>
  Boolean(
    env.RESUME_STORAGE === 'cloudinary' &&
      env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
  );

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured
};
