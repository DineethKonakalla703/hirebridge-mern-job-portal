const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe('Administrator Moderation & Stats API', () => {
  it('allows admin to view stats, deactivate users, and remove inappropriate jobs', async () => {
    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin@example.com',
      password: 'Password@123',
      role: 'admin'
    });
    const adminToken = generateToken(admin);

    const recReg = await request(app).post('/api/auth/register').send({
      name: 'Bad Recruiter',
      email: 'badrec@example.com',
      password: 'Password@123',
      role: 'recruiter'
    });
    const recToken = recReg.body.data.token;
    const recId = recReg.body.data.user._id;

    await request(app)
      .put('/api/companies/my')
      .set('Authorization', `Bearer ${recToken}`)
      .send({
        name: 'Spam Corp',
        industry: 'Other',
        location: 'Unknown',
        description: 'Company description for testing moderation.'
      });

    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recToken}`)
      .send({
        title: 'Suspicious Listing',
        description: 'This is a test job listing that an admin will remove.',
        location: 'Remote',
        jobType: 'Remote',
        experienceLevel: 'Fresher'
      });
    const jobId = jobRes.body.data.job._id;

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.stats.totalJobs).toBe(1);

    const deactivateRes = await request(app)
      .patch(`/api/admin/users/${recId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivateRes.statusCode).toBe(200);
    expect(deactivateRes.body.data.user.isActive).toBe(false);

    const delJobRes = await request(app)
      .delete(`/api/admin/jobs/${jobId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delJobRes.statusCode).toBe(200);
  });
});
