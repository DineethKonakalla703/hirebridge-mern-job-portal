const request = require('supertest');
const app = require('../app');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

const VALID_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF',
  'ascii'
);

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

const setupJobAndCandidate = async () => {
  const recReg = await request(app).post('/api/auth/register').send({
    name: 'Recruiter',
    email: 'rec@example.com',
    password: 'Password@123',
    role: 'recruiter'
  });
  const recToken = recReg.body.data.token;

  await request(app)
    .put('/api/companies/my')
    .set('Authorization', `Bearer ${recToken}`)
    .send({
      name: 'Orbit Systems',
      industry: 'Tech',
      location: 'Austin, TX',
      description: 'Software engineering team focused on APIs.'
    });

  const jobRes = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${recToken}`)
    .send({
      title: 'Backend Node Developer',
      description: 'Build reliable backend REST endpoints with Express and MongoDB.',
      location: 'Austin, TX',
      jobType: 'Full-Time',
      experienceLevel: 'Fresher'
    });

  const candReg = await request(app).post('/api/auth/register').send({
    name: 'Candidate One',
    email: 'cand1@example.com',
    password: 'Password@123',
    role: 'candidate'
  });
  const candToken = candReg.body.data.token;

  await request(app)
    .post('/api/candidates/resume')
    .set('Authorization', `Bearer ${candToken}`)
    .attach('resume', VALID_PDF_BUFFER, {
      filename: 'resume.pdf',
      contentType: 'application/pdf'
    });

  return {
    recToken,
    candToken,
    jobId: jobRes.body.data.job._id
  };
};

describe('Job Applications, Duplicate Prevention, Withdraw & Status Updates', () => {
  it('submits application, blocks duplicate application, and updates status', async () => {
    const { recToken, candToken, jobId } = await setupJobAndCandidate();

    const applyRes = await request(app)
      .post(`/api/applications/${jobId}`)
      .set('Authorization', `Bearer ${candToken}`)
      .send({ coverLetter: 'Interested in the backend role.' });

    expect(applyRes.statusCode).toBe(201);
    const appId = applyRes.body.data.application._id;

    // Duplicate prevention
    const dupApply = await request(app)
      .post(`/api/applications/${jobId}`)
      .set('Authorization', `Bearer ${candToken}`)
      .send({ coverLetter: 'Second attempt' });

    expect(dupApply.statusCode).toBe(409);

    // Recruiter views applicants and updates status to Shortlisted
    const listRes = await request(app)
      .get(`/api/applications/job/${jobId}`)
      .set('Authorization', `Bearer ${recToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.applications).toHaveLength(1);

    const statusRes = await request(app)
      .patch(`/api/applications/${appId}/status`)
      .set('Authorization', `Bearer ${recToken}`)
      .send({ status: 'Shortlisted', note: 'Strong portfolio' });

    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.data.application.status).toBe('Shortlisted');

    // Candidate cannot withdraw once Shortlisted
    const blockedWithdraw = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${candToken}`);
    expect(blockedWithdraw.statusCode).toBe(400);
  });

  it('allows candidate to withdraw while Applied and prevents modifying another candidate application', async () => {
    const { candToken, jobId } = await setupJobAndCandidate();

    const applyRes = await request(app)
      .post(`/api/applications/${jobId}`)
      .set('Authorization', `Bearer ${candToken}`)
      .send({});
    const appId = applyRes.body.data.application._id;

    const otherCand = await request(app).post('/api/auth/register').send({
      name: 'Other Candidate',
      email: 'other@example.com',
      password: 'Password@123',
      role: 'candidate'
    });

    const forbiddenWithdraw = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${otherCand.body.data.token}`);
    expect(forbiddenWithdraw.statusCode).toBe(403);

    const okWithdraw = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${candToken}`);
    expect(okWithdraw.statusCode).toBe(200);
  });
});
