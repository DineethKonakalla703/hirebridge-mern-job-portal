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

describe('Resume Upload Validation & Private Access Control', () => {
  it('accepts valid PDF, rejects non-PDF and fake PDF content, and restricts download access', async () => {
    const candReg = await request(app).post('/api/auth/register').send({
      name: 'Cand Resume',
      email: 'candres@example.com',
      password: 'Password@123',
      role: 'candidate'
    });
    const candToken = candReg.body.data.token;
    const candId = candReg.body.data.user._id;

    // Reject non-PDF file
    const txtReject = await request(app)
      .post('/api/candidates/resume')
      .set('Authorization', `Bearer ${candToken}`)
      .attach('resume', Buffer.from('hello world'), {
        filename: 'resume.txt',
        contentType: 'text/plain'
      });
    expect(txtReject.statusCode).toBe(400);

    // Reject spoofed .pdf without %PDF- magic bytes
    const fakePdfReject = await request(app)
      .post('/api/candidates/resume')
      .set('Authorization', `Bearer ${candToken}`)
      .attach('resume', Buffer.from('not really a pdf'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf'
      });
    expect(fakePdfReject.statusCode).toBe(400);

    // Accept valid PDF
    const okUpload = await request(app)
      .post('/api/candidates/resume')
      .set('Authorization', `Bearer ${candToken}`)
      .attach('resume', VALID_PDF_BUFFER, {
        filename: 'my_cv.pdf',
        contentType: 'application/pdf'
      });
    expect(okUpload.statusCode).toBe(200);
    expect(okUpload.body.data.resume.originalName).toBe('my_cv.pdf');

    // Owner candidate can download
    const ownerGet = await request(app)
      .get(`/api/candidates/resume/${candId}`)
      .set('Authorization', `Bearer ${candToken}`);
    expect(ownerGet.statusCode).toBe(200);
    expect(ownerGet.headers['content-type']).toContain('application/pdf');

    // Unrelated recruiter cannot access candidate resume
    const otherRec = await request(app).post('/api/auth/register').send({
      name: 'Unrelated Recruiter',
      email: 'unrelated@example.com',
      password: 'Password@123',
      role: 'recruiter'
    });
    const blockedGet = await request(app)
      .get(`/api/candidates/resume/${candId}`)
      .set('Authorization', `Bearer ${otherRec.body.data.token}`);
    expect(blockedGet.statusCode).toBe(403);

    // Oversized (>5MB) PDF must be rejected
    const oversizedBuffer = Buffer.concat([
      VALID_PDF_BUFFER,
      Buffer.alloc(5 * 1024 * 1024 + 1024, 'a')
    ]);
    const bigUpload = await request(app)
      .post('/api/candidates/resume')
      .set('Authorization', `Bearer ${candToken}`)
      .attach('resume', oversizedBuffer, {
        filename: 'too_big.pdf',
        contentType: 'application/pdf'
      });
    expect(bigUpload.statusCode).toBe(400);

    // Applied recruiter CAN access the candidate's resume
    const appliedRec = await request(app).post('/api/auth/register').send({
      name: 'Hiring Recruiter',
      email: 'hiring@example.com',
      password: 'Password@123',
      role: 'recruiter'
    });
    const recToken = appliedRec.body.data.token;
    await request(app)
      .put('/api/companies/my')
      .set('Authorization', `Bearer ${recToken}`)
      .send({
        name: 'VerifyCorp',
        industry: 'Tech',
        location: 'Remote',
        description: 'Testing resume access control for applicants.'
      });
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recToken}`)
      .send({
        title: 'QA Engineer',
        description: 'Test API endpoints and frontend user flows.',
        location: 'Remote',
        jobType: 'Remote',
        experienceLevel: 'Fresher'
      });
    await request(app)
      .post(`/api/applications/${jobRes.body.data.job._id}`)
      .set('Authorization', `Bearer ${candToken}`)
      .send({});

    const recGetResume = await request(app)
      .get(`/api/candidates/resume/${candId}`)
      .set('Authorization', `Bearer ${recToken}`);
    expect(recGetResume.statusCode).toBe(200);
    expect(recGetResume.headers['content-type']).toContain('application/pdf');
  });
});
