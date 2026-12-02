const request = require('supertest');
const app = require('../app');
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

const registerRecruiterWithCompany = async (email = 'rec1@example.com', companyName = 'CloudScale') => {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Recruiter One',
    email,
    password: 'Password@123',
    role: 'recruiter'
  });
  const token = reg.body.data.token;

  await request(app)
    .put('/api/companies/my')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: companyName,
      industry: 'Software',
      location: 'Austin, TX',
      description: 'Building scalable cloud tools for engineering teams.'
    });

  return token;
};

describe('Jobs CRUD, Search, Filtering & Pagination', () => {
  it('requires company profile before creating a job', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'No Company Recruiter',
      email: 'nocomp@example.com',
      password: 'Password@123',
      role: 'recruiter'
    });

    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${reg.body.data.token}`)
      .send({
        title: 'Junior MERN Developer',
        description: 'Build full stack web applications using React and Node.',
        location: 'Remote',
        jobType: 'Remote',
        experienceLevel: 'Fresher'
      });

    expect(res.statusCode).toBe(400);
  });

  it('creates, updates, toggles status, searches, filters, and deletes jobs', async () => {
    const token1 = await registerRecruiterWithCompany('rec1@example.com', 'AlphaTech');
    const token2 = await registerRecruiterWithCompany('rec2@example.com', 'BetaLabs');

    const create1 = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'MERN Stack Developer',
        description: 'Develop modern REST APIs and React UI components.',
        location: 'Austin, TX',
        jobType: 'Full-Time',
        experienceLevel: 'Fresher',
        salaryMin: 60000,
        salaryMax: 85000,
        skillsRequired: ['React', 'Node.js', 'MongoDB']
      });
    expect(create1.statusCode).toBe(201);
    const jobId = create1.body.data.job._id;

    await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${token2}`)
      .send({
        title: 'Python Data Intern',
        description: 'Analyze datasets and build ETL scripts for analytics.',
        location: 'Remote',
        jobType: 'Internship',
        experienceLevel: 'Fresher',
        salaryMin: 25000,
        salaryMax: 35000,
        skillsRequired: ['Python', 'SQL']
      });

    // Search by company name
    const companySearch = await request(app).get('/api/jobs?search=AlphaTech');
    expect(companySearch.statusCode).toBe(200);
    expect(companySearch.body.data.jobs).toHaveLength(1);
    expect(companySearch.body.data.jobs[0].title).toBe('MERN Stack Developer');

    // Filter by jobType and minSalary
    const filtered = await request(app).get('/api/jobs?jobType=Internship&minSalary=30000');
    expect(filtered.statusCode).toBe(200);
    expect(filtered.body.data.jobs).toHaveLength(1);
    expect(filtered.body.data.jobs[0].title).toBe('Python Data Intern');

    // Cross-recruiter edit must be forbidden
    const forbiddenEdit = await request(app)
      .put(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ title: 'Hijacked Title' });
    expect(forbiddenEdit.statusCode).toBe(403);

    // Owner toggles job inactive -> hidden from public active jobs
    const toggleRes = await request(app)
      .patch(`/api/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ isActive: false });
    expect(toggleRes.statusCode).toBe(200);
    expect(toggleRes.body.data.job.isActive).toBe(false);

    const activeList = await request(app).get('/api/jobs');
    expect(activeList.body.data.jobs).toHaveLength(1);

    // Invalid ObjectId handling
    const badId = await request(app).get('/api/jobs/not-a-valid-id');
    expect(badId.statusCode).toBe(400);

    // Owner deletes job
    const delRes = await request(app)
      .delete(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${token1}`);
    expect(delRes.statusCode).toBe(200);
  });
});
