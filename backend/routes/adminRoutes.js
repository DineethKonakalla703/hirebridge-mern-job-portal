const express = require('express');
const {
  getPlatformStats,
  getAllUsers,
  updateUserStatus,
  getAllJobsAdmin,
  toggleJobStatusAdmin,
  deleteJobAdmin
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/stats', getPlatformStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/jobs', getAllJobsAdmin);
router.patch('/jobs/:id/status', toggleJobStatusAdmin);
router.delete('/jobs/:id', deleteJobAdmin);

module.exports = router;
