const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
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

describe('Authentication & Authorization API', () => {
  it('registers a candidate and returns JWT token + creates profile', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password@123',
      role: 'candidate'
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('candidate');
  });

  it('rejects public registration with admin role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'fakeadmin@example.com',
      password: 'Password@123',
      role: 'admin'
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password@123'
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Jane Two',
      email: 'jane@example.com',
      password: 'Password@123'
    });

    expect(dup.statusCode).toBe(409);
  });

  it('logs in registered user with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Recruiter Bob',
      email: 'bob@example.com',
      password: 'Password@123',
      role: 'recruiter'
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword'
    });
    expect(badLogin.statusCode).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'Password@123'
    });
    expect(goodLogin.statusCode).toBe(200);
    expect(goodLogin.body.data.token).toBeDefined();
    expect(goodLogin.body.data.user.role).toBe('recruiter');
  });

  it('blocks deactivated user from logging in', async () => {
    await User.create({
      name: 'Suspended User',
      email: 'suspended@example.com',
      password: 'Password@123',
      role: 'candidate',
      isActive: false
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'suspended@example.com',
      password: 'Password@123'
    });

    expect(res.statusCode).toBe(403);
  });

  it('enforces role-based authorization and rejects unauthenticated requests', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.statusCode).toBe(401);

    const candRes = await request(app).post('/api/auth/register').send({
      name: 'Cand User',
      email: 'cand@example.com',
      password: 'Password@123',
      role: 'candidate'
    });
    const candToken = candRes.body.data.token;

    const recruiterOnly = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${candToken}`)
      .send({ title: 'Test' });
    expect(recruiterOnly.statusCode).toBe(403);

    const adminOnly = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${candToken}`);
    expect(adminOnly.statusCode).toBe(403);
  });
});
